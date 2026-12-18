import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import type { GearNoun } from '#/features/gear/common/constants/gear.constants';
import { handAddOver } from '#/features/gear/common/lib/add-handoff';
import {
  type FormValues,
  isSameForm,
} from '#/features/gear/common/lib/draft-merge';
import { gearTitle } from '#/features/gear/common/lib/gear-inventory';

import {
  type SaveMessage,
  useSaveMessages,
} from '#/shared/hooks/use-edit-save';
import { useSending } from '#/shared/hooks/use-sending';
import { ApiError } from '#/shared/lib/api-client';
import { rememberReturn } from '#/shared/lib/list/list-return';

/** What was sent, and how the api gives the same values back. */
export type AddAttempt = { raw: FormValues; saved: FormValues };

type Titled = { brand: string; model: string; nickname?: string | null };

/**
 * What to do with an item found by the draft's ID. It exists, so the add
 * succeeded; the Edit screen shows the item when the form has changed since, or
 * when no attempt matches what was found (spec: AC24).
 */
export function decideAdd(
  found: FormValues,
  attempts: AddAttempt[],
  draft: FormValues
) {
  const match = attempts.find((attempt) => isSameForm(found, attempt.saved));
  if (match && isSameForm(draft, match.raw))
    return { outcome: 'added' } as const;
  return {
    outcome: 'handOver',
    sent: (match ?? attempts.at(-1)!).raw,
    isChangedElsewhere: !match,
  } as const;
}

/**
 * The Add screen of a gear type: a client-made ID, every unconfirmed attempt, and
 * the read that settles a lost answer or ID_IN_USE (spec: AC22, AC24).
 */
export function useGearAdd<
  Item extends Titled & { id: string },
  Body extends Titled,
  Values extends object,
>({
  noun,
  form,
  setMessage,
  showRefusal,
  toBody,
  valuesOfBody,
  valuesOfItem,
  create,
  readLatest,
  paths,
}: {
  noun: GearNoun;
  form: { getValues: () => object };
  setMessage: (message: SaveMessage | null) => void;
  /** Shows a refusal of the values: field errors, or the reason. */
  showRefusal: (error: ApiError) => void;
  toBody: (draftId: string, values: Values) => Body;
  valuesOfBody: (body: Body) => FormValues;
  valuesOfItem: (item: Item) => FormValues;
  create: (body: Body) => Promise<Item>;
  readLatest: (id: string) => Promise<Item>;
  paths: {
    list: string;
    details: (id: string) => string;
    edit: (id: string) => string;
  };
}) {
  const router = useRouter();
  const translate = useTranslations('gear.add');
  const saveMessages = useSaveMessages();
  // Busy until the next page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  // Made once for this draft. A retry after a lost response sends the same ID, so
  // the api applies at most one of the attempts.
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  // What was sent without an answer: any of them may be what was saved.
  const [attempts, setAttempts] = useState<AddAttempt[]>([]);
  const { isSending, send } = useSending();
  const titleOf = (item: Titled) =>
    gearTitle({ ...item, nickname: item.nickname ?? null });
  const currentForm = () => ({ ...form.getValues() }) as FormValues;

  function toastAdded(item: Item) {
    toast.add({
      title: translate('added', { title: titleOf(item), type: noun.one }),
      type: 'success',
    });
  }

  // Opens the new item (spec: after a successful add).
  function added(item: Item) {
    toastAdded(item);
    rememberReturn({
      path: paths.list,
      itemId: item.id,
      scrollY: 0,
      isNew: true,
    });
    startTransition(() => router.replace(paths.details(item.id)));
  }

  async function finish(item: Item, title: string, attempt: AddAttempt) {
    // Typed while it was sent: kept, on the Edit screen.
    if (isSameForm(currentForm(), attempt.raw)) added(item);
    else await confirmAdd(title, [attempt]);
  }

  // After a lost response or ID_IN_USE. The ID was made for this draft, so an
  // existing item means the add succeeded; a 404 proves nothing, because the add
  // can still commit.
  async function confirmAdd(title: string, sent: AddAttempt[]) {
    let latest: Item;
    try {
      latest = await readLatest(draftId);
    } catch (error) {
      setAttempts(sent);
      setIsUnconfirmed(true);
      setMessage(
        saveMessages.unconfirmed(
          title,
          translate('retry', { type: noun.one }),
          error
        )
      );
      return;
    }
    const draft = currentForm();
    const decision = decideAdd(valuesOfItem(latest), sent, draft);
    if (decision.outcome === 'added') {
      added(latest);
      return;
    }
    handAddOver(latest.id, {
      sent: decision.sent,
      draft,
      isChangedElsewhere: decision.isChangedElsewhere,
    });
    toastAdded(latest);
    startTransition(() => router.replace(paths.edit(latest.id)));
  }

  function refused(error: ApiError, title: string) {
    if (error.code === ERROR_CODES.ITEM_DELETED) {
      // Adding it again is the photographer's choice, with a new ID.
      setDraftId(crypto.randomUUID());
      setIsUnconfirmed(false);
      setAttempts([]);
      setMessage({
        text: translate('deletedElsewhere', { title, type: noun.one }),
        isError: true,
      });
      return;
    }
    showRefusal(error);
  }

  async function addGear(values: Values) {
    const body = toBody(draftId, values);
    const title = titleOf(body);
    const attempt = {
      raw: values as FormValues,
      saved: valuesOfBody(body),
    };
    try {
      const created = await send(() => create(body));
      await finish(created, title, attempt);
    } catch (error) {
      if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
        refused(error, title);
        // A refused retry settles only itself: an earlier add can still apply.
        // ITEM_DELETED settles them all.
        if (error.code !== ERROR_CODES.ITEM_DELETED && attempts.length > 0) {
          await send(() => confirmAdd(title, attempts));
        }
      } else {
        await send(() => confirmAdd(title, [...attempts, attempt]));
      }
    }
  }

  return { addGear, isUnconfirmed, isSending, isNavigating: navigating };
}
