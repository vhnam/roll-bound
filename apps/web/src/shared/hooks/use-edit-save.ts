import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { useSending } from '#/shared/hooks/use-sending';
import {
  ApiError,
  isNotFound,
  isRefusal,
  isSessionEnded,
} from '#/shared/lib/api-client';
import { capitalize } from '#/shared/lib/capitalize';
import {
  type FormValues,
  isSameForm,
  isSameValue,
  mergeDraft,
} from '#/shared/lib/form/draft-merge';

export type SaveMessage = {
  text: string;
  isError: boolean;
  /** Shows a Sign in link beside the text. */
  needsSignIn?: boolean;
};

/** The words of a save's messages, in the person's language. */
export function useSaveMessages() {
  const translate = useTranslations('form.save');
  return {
    sessionEnded: {
      text: translate('sessionEnded'),
      isError: true,
      needsSignIn: true,
    } satisfies SaveMessage,
    checkFields: {
      text: translate('checkFields'),
      isError: true,
    } satisfies SaveMessage,
    /** The api refused the save for a reason that is not about a field. */
    refused: (reason: string): SaveMessage => ({
      text: translate('refused', { reason }),
      isError: true,
    }),
    /**
     * For a save without an answer. `retry` is what to press to try again, such as
     * "Press Save changes again." `error` is why it couldn't be checked.
     */
    unconfirmed: (
      title: string,
      retry: string,
      error?: unknown
    ): SaveMessage => {
      const needsSignIn = isSessionEnded(error);
      return {
        text: translate('unconfirmed', {
          title,
          next: needsSignIn ? translate('sessionEndedSave') : retry,
        }),
        isError: true,
        needsSignIn,
      };
    },
  };
}

/** What the Edit screen shows above the form about the item on the server. */
export type SaveConflict =
  | {
      kind: 'changed';
      isLoading: boolean;
      hasLoadFailed: boolean;
      needsSignIn?: boolean;
    }
  | { kind: 'deleted' }
  | { kind: 'addedThenChanged' };

export type EditSaveOptions<
  Item,
  Values extends FieldValues,
  Context,
  Output,
> = {
  item: Item;
  noun: string;
  title: (item: Item) => string;
  readHandoff?: (
    id: string
  ) =>
    | { sent: FormValues; draft: FormValues; isChangedElsewhere: boolean }
    | undefined;
  dropHandoff?: (id: string) => void;
  form: UseFormReturn<Values, Context, Output>;
  toValues: (item: Item) => Values;
  /** The item that valid form values describe, on top of `base`. */
  toItem: (base: Item, values: Values) => Item;
  update: (item: Item) => Promise<Item>;
  fetchLatest: (id: string) => Promise<Item>;
  /** The fields that count as one when two sets of changes are merged. */
  groupsOf: (sides: Values[]) => readonly (readonly string[])[];
  describe: (field: string, value: unknown) => string;
  /** `before` is what the form was based on. */
  onSaved: (saved: Item, before: Item) => void;
  /** The api refused the values: shows why. */
  onRefused: (error: ApiError) => void;
  setMessage: (message: SaveMessage | null) => void;
};

// `raw` is the form as sent; `saved` is how the api gives the same values back.
type Attempt = { raw: FormValues; saved: FormValues };

/** Saving an Edit screen: lost responses (AC24) and changes on another device (AC25). */
export function useEditSave<
  Item extends { id: string; version: number },
  Values extends FieldValues,
  Context,
  Output,
>({
  item,
  noun,
  title,
  readHandoff,
  dropHandoff,
  form: anyForm,
  toValues,
  toItem,
  update,
  fetchLatest,
  groupsOf,
  describe,
  onSaved,
  onRefused,
  setMessage,
}: EditSaveOptions<Item, Values, Context, Output>) {
  const translate = useTranslations('form.save');
  const saveMessages = useSaveMessages();
  // shortcut: one cast, as in OwnershipSection; only whole-form reads and writes are used.
  const form = anyForm as unknown as UseFormReturn<FormValues>;
  function notesFor(prefix: string, values: FormValues, fields: string[]) {
    return Object.fromEntries(
      fields.map((field) => [
        field,
        translate('note', { prefix, value: describe(field, values[field]) }),
      ])
    );
  }

  // The version the form is based on. A refetch must not move it, or the next
  // save would overwrite another device's change without asking.
  const [base, setBase] = useState(item);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  // An add that was confirmed late opens this screen with what was sent.
  const [handoff] = useState(() => readHandoff?.(item.id));
  const [conflict, setConflict] = useState<SaveConflict | null>(
    handoff?.isChangedElsewhere ? { kind: 'addedThenChanged' } : null
  );
  const { isSending, send } = useSending();
  const valuesOf = (of: Item) => toValues(of) as FormValues;
  const [notes, setNotes] = useState<Record<string, string>>(() => {
    if (!handoff?.isChangedElsewhere) return {};
    const latest = valuesOf(item);
    const differing = Object.keys(latest).filter(
      (field) => !isSameValue(latest[field], handoff.sent[field])
    );
    return notesFor(translate('youEntered'), handoff.sent, differing);
  });

  const isDirty = form.formState.isDirty;

  // Show the value cached by the list or details screen. A fresh read can replace
  // it only before the photographer changes the form.
  useEffect(() => {
    if (
      item.version === base.version ||
      isSending ||
      attempts.length > 0 ||
      conflict ||
      isDirty
    ) {
      return;
    }
    form.reset(toValues(item) as FormValues);
    // oxlint-disable-next-line react/set-state-in-effect -- Sync pristine form base with the fresh query result.
    setBase(item);
  }, [
    item,
    base.version,
    isSending,
    attempts.length,
    conflict,
    isDirty,
    form,
    toValues,
  ]);

  const draft = () => ({ ...form.getValues() });

  /** Makes `latest` the saved values and puts `values` in the form as the draft. */
  function rebase(latest: Item, values?: FormValues) {
    form.reset(valuesOf(latest));
    // In the fields' order, so a list is written after the controls that rebuild it.
    for (const [field, value] of Object.entries(values ?? {})) {
      form.setValue(field, value, { shouldDirty: true });
    }
    setBase(latest);
    setAttempts([]);
  }

  /** `from` is what the photographer changed the form from. */
  function merge(from: FormValues, mine: FormValues, latest: Item) {
    const sides = [from, mine, valuesOf(latest)] as Values[];
    return mergeDraft(from, mine, valuesOf(latest), groupsOf(sides));
  }

  function saved(latest: Item, sent: FormValues) {
    const mine = draft();
    setNotes({});
    setConflict(null);
    if (isSameForm(mine, sent)) {
      form.reset(mine);
      setBase(latest);
      setAttempts([]);
      onSaved(latest, base);
      return;
    }
    rebase(latest, merge(sent, mine, latest).values);
    setMessage({ text: translate('earlierSaved'), isError: false });
  }

  function deleted() {
    setConflict({ kind: 'deleted' });
    setMessage({ text: translate('notSaved'), isError: true });
  }

  function changedElsewhere() {
    setConflict({ kind: 'changed', isLoading: false, hasLoadFailed: false });
    setMessage({ text: translate('notSaved'), isError: true });
  }

  function unconfirmed(sent: Attempt[], error?: unknown) {
    setAttempts(sent);
    setMessage(
      saveMessages.unconfirmed(title(base), translate('retrySave'), error)
    );
  }

  // After a lost response or a stale refusal: read the item and compare it with
  // every unconfirmed attempt, so an own earlier save never looks like another's.
  async function recover(sent: Attempt[]) {
    let latest: Item;
    try {
      latest = await fetchLatest(base.id);
    } catch (error) {
      if (isNotFound(error)) deleted();
      else if (sent.length > 0) unconfirmed(sent, error);
      else changedElsewhere();
      return;
    }
    const match = sent.find((attempt) =>
      isSameForm(valuesOf(latest), attempt.saved)
    );
    if (match) saved(latest, match.raw);
    else if (latest.version === base.version) unconfirmed(sent);
    else changedElsewhere();
  }

  async function save(values: Values) {
    if (conflict && conflict.kind !== 'addedThenChanged') return;
    // With a save unconfirmed, the saved values may be out of date: send anyway.
    if (attempts.length === 0 && isSameForm(valuesOf(base), values)) {
      setMessage({ text: translate('noChanges'), isError: false });
      return;
    }
    const next = toItem(base, values);
    const raw: FormValues = { ...values };
    try {
      saved(await send(() => update(next)), raw);
    } catch (error) {
      if (isRefusal(error)) {
        onRefused(error);
        // A refused retry settles only itself: an earlier save can still apply.
        if (attempts.length > 0) await send(() => recover(attempts));
      } else {
        const lost = !(error instanceof ApiError);
        await send(() =>
          recover(
            lost ? [...attempts, { raw, saved: valuesOf(next) }] : attempts
          )
        );
      }
    }
  }

  async function resolve(keepMine: boolean) {
    setConflict({ kind: 'changed', isLoading: true, hasLoadFailed: false });
    let latest: Item;
    try {
      latest = await fetchLatest(base.id);
    } catch (error) {
      if (isNotFound(error)) deleted();
      else {
        setConflict({
          kind: 'changed',
          isLoading: false,
          hasLoadFailed: true,
          needsSignIn: isSessionEnded(error),
        });
      }
      return;
    }
    if (keepMine) {
      const { values, others } = merge(valuesOf(base), draft(), latest);
      setNotes(notesFor(translate('otherDevice'), valuesOf(latest), others));
      rebase(latest, values);
    } else {
      setNotes({});
      rebase(latest);
    }
    setConflict(null);
    setMessage(null);
  }

  // What was typed after the add was sent goes back in, as unsaved changes.
  useEffect(() => {
    if (!handoff) return;
    const { sent, draft: mine } = handoff;
    dropHandoff?.(item.id);
    if (isSameForm(mine, sent)) return;
    const { values } = merge(sent, mine, item);
    for (const [field, value] of Object.entries(values)) {
      form.setValue(field, value, { shouldDirty: true });
    }
    // Once, for the item the screen opened with.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // `Noun` starts a sentence in languages that capitalize it.
  const nouns = {
    noun,
    Noun: capitalize(noun),
  };
  const noticeTitle = {
    changed: translate('changedElsewhere', nouns),
    deleted: translate('deletedElsewhere', nouns),
    addedThenChanged: translate('addedThenChanged', nouns),
  };

  return {
    base,
    save,
    isSending,
    notes,
    conflict,
    notice: conflict && noticeTitle[conflict.kind],
    takeLatest: () => void resolve(false),
    keepMine: () => void resolve(true),
    isUnconfirmed: attempts.length > 0,
    isDeleted: conflict?.kind === 'deleted',
    isBlocked: conflict?.kind === 'changed' || conflict?.kind === 'deleted',
  };
}

export type EditSave = Pick<
  ReturnType<typeof useEditSave>,
  'notes' | 'conflict' | 'notice' | 'takeLatest' | 'keepMine'
>;
