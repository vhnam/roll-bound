import { IconX } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
import {
  isOpticsComplete,
  markingRange,
  parseFStop,
  presetMarkings,
  rebuildMarkings,
  smallestApertureChoices,
  sortMarkings,
  type StopSpacingValue,
  STOP_SPACINGS,
} from '#/features/gear/common/lib/aperture-markings';
import {
  parseFocalLength,
  parseMaxAperture,
} from '#/features/gear/common/lib/optics';

import { FieldNote, useFieldNotes } from '#/shared/components/form/field-note';
import {
  SelectField,
  selectOptions,
} from '#/shared/components/form/select-field';
import { useFieldMessage } from '#/shared/hooks/use-field-message';

import { FormSection } from './form-section';
import { ListUndo, useListUndo } from './list-undo';

const ADD_INPUT_ID = 'addFStop';

/** The widest f-number of a maximum aperture as typed, or null while it isn't valid. */
function widestOf(maxAperture: string) {
  const aperture = parseMaxAperture(maxAperture);
  return aperture
    ? Math.min(
        aperture.maxApertureWide,
        aperture.maxApertureTele ?? aperture.maxApertureWide
      )
    : null;
}

/** The preset for the range and spacing in the form, or none while they aren't set. */
function presetOf({
  maxAperture,
  smallestAperture,
  stopSpacing,
}: {
  maxAperture: string;
  smallestAperture: string;
  stopSpacing: StopSpacingValue;
}) {
  const widest = widestOf(maxAperture);
  return widest === null || smallestAperture === '' || stopSpacing === 'custom'
    ? null
    : presetMarkings(widest, Number(smallestAperture), stopSpacing);
}

/** The fields of a standalone or built-in lens that the markings read and write. */
export type MarkingsFields = {
  focalLength: string;
  maxAperture: string;
  smallestAperture: string;
  stopSpacing: StopSpacingValue;
  apertures: number[];
};

type ApertureMarkingsSectionProps<
  Values extends MarkingsFields,
  Context,
  Output,
> = {
  form: UseFormReturn<Values, Context, Output>;
  /** Called after a change the form's change event doesn't see (a click). */
  onEdit: () => void;
};

/** The aperture markings of a standalone lens, or of a camera's built-in lens. */
export function ApertureMarkingsSection<
  Values extends MarkingsFields,
  Context,
  Output,
>({
  form: anyForm,
  onEdit,
}: ApertureMarkingsSectionProps<Values, Context, Output>) {
  const translate = useTranslations('gear.markings');
  const labels = useGearLabels();
  const fieldMessage = useFieldMessage();
  // shortcut: one cast; the constraint guarantees these fields, RHF's types can't express it.
  const form = anyForm as unknown as UseFormReturn<MarkingsFields>;
  const {
    control,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = form;
  const focalLength = watch('focalLength');
  const maxAperture = watch('maxAperture');
  const widest = widestOf(maxAperture);
  const smallest = watch('smallestAperture');
  const apertures = watch('apertures');
  const spacing = watch('stopSpacing');
  const smallestOptions = sortMarkings([
    ...(widest === null ? [] : smallestApertureChoices(widest, spacing)),
    // The current value stays offered, such as the last marking of a custom list.
    ...(widest !== null && Number(smallest) > widest ? [Number(smallest)] : []),
  ]).map((value) => ({ value: String(value), label: `f/${value}` }));

  const notes = useFieldNotes();
  const [addText, setAddText] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  // The last preset applied: values outside it are the photographer's own additions.
  // A saved lens starts from the preset its markings came from.
  const [initialPreset] = useState(() => presetOf(getValues()) ?? []);
  const lastPreset = useRef<number[]>(initialPreset);
  // After a chip is removed: the index of the chip to focus, or the add field.
  const focusIndex = useRef<number | null>(null);
  const chipList = useRef<HTMLUListElement>(null);

  const setMarkings = (values: number[]) =>
    setValue('apertures', values, {
      shouldDirty: true,
      // Read when called: after a failed save, the list's error updates as it changes.
      shouldValidate: form.formState.isSubmitted,
    });

  const valuesNow = () => {
    const values = getValues();
    return {
      maxAperture: values.maxAperture,
      smallestAperture: values.smallestAperture,
      stopSpacing: values.stopSpacing,
      apertures: values.apertures,
    };
  };
  // The section before its latest change, with the preset its list came from.
  const previous = useRef({ ...valuesNow(), preset: initialPreset });
  useEffect(() => {
    previous.current = { ...valuesNow(), preset: lastPreset.current };
  });
  type Snapshot = typeof previous.current;
  const { defaultValues } = form.formState;
  const undo = useListUndo<Snapshot>(() => [
    valuesNow(),
    defaultValues?.apertures,
    defaultValues?.smallestAperture,
    defaultValues?.stopSpacing,
  ]);
  const restoring = useRef(false);

  /** Builds the preset from the current range and spacing; with keepAdded, keeps additions that fit. */
  function applyPreset(keepAdded: boolean) {
    const values = getValues();
    const preset = presetOf(values);
    if (!preset) return;
    setMarkings(
      keepAdded
        ? rebuildMarkings(values.apertures, lastPreset.current, preset)
        : preset
    );
    lastPreset.current = preset;
  }

  /** A new range or spacing: Undo brings back a list that was edited by hand. */
  function changeRange() {
    if (restoring.current) return;
    const before = previous.current;
    const isByHand =
      before.apertures.length > 0 &&
      (before.stopSpacing === 'custom' ||
        String(before.apertures) !== String(before.preset));
    applyPreset(true);
    // Several changes in a row: the list from before the first.
    const saved = undo.offer?.saved ?? (isByHand ? before : null);
    if (saved) undo.show(translate('rebuilt'), saved);
    previous.current = { ...valuesNow(), preset: lastPreset.current };
  }
  const changeRangeRef = useRef(changeRange);
  useEffect(() => {
    changeRangeRef.current = changeRange;
  });

  // A new maximum aperture, smallest aperture or spacing rebuilds the preset.
  useEffect(
    () =>
      form.subscribe({
        name: ['maxAperture', 'smallestAperture', 'stopSpacing'],
        exact: true,
        formState: { values: true },
        callback: () => changeRangeRef.current(),
      }),
    [form]
  );

  // No dependencies: runs after every render, and acts only when a target is set.
  useEffect(() => {
    if (focusIndex.current === null) return;
    const chips = chipList.current?.querySelectorAll('button');
    const target =
      chips?.[Math.min(focusIndex.current, chips.length - 1)] ??
      document.getElementById(ADD_INPUT_ID);
    target?.focus();
    focusIndex.current = null;
  });

  function remove(index: number) {
    setMarkings(apertures.filter((_, position) => position !== index));
    focusIndex.current = index;
    setAnnouncement(translate('removed', { stop: `f/${apertures[index]}` }));
    onEdit();
  }

  function add() {
    const value = parseFStop(addText);
    if (value === null) {
      setAddError(translate('invalid'));
    } else if (widest !== null && value < widest) {
      setAddError(
        translate('tooWide', { stop: `f/${value}`, widest: `f/${widest}` })
      );
    } else if (apertures.includes(value)) {
      setAddError(translate('duplicate', { stop: `f/${value}` }));
    } else {
      setMarkings(sortMarkings([...apertures, value]));
      setAddText('');
      setAddError(null);
      setAnnouncement(translate('added', { stop: `f/${value}` }));
      onEdit();
    }
  }

  function restore({ preset, ...saved }: Snapshot) {
    restoring.current = true;
    lastPreset.current = preset;
    for (const [field, value] of Object.entries(saved)) {
      setValue(field as keyof typeof saved, value as never, {
        shouldDirty: true,
        shouldValidate: form.formState.isSubmitted,
      });
    }
    restoring.current = false;
  }

  function reset() {
    const before = { ...valuesNow(), preset: lastPreset.current };
    applyPreset(false);
    if (String(before.apertures) !== String(getValues('apertures'))) {
      undo.show(translate('reset'), before);
    }
    onEdit();
  }

  function clear() {
    const before = { ...valuesNow(), preset: lastPreset.current };
    restore({
      ...before,
      apertures: [],
      smallestAperture: '',
      stopSpacing: 'full',
      preset: [],
    });
    const count = before.apertures.length;
    undo.show(
      count > 0 ? translate('cleared', { count }) : translate('rangeCleared'),
      before
    );
    onEdit();
  }

  const markingsError =
    errors.apertures?.message ?? errors.apertures?.root?.message;
  const range = markingRange(apertures);
  const summary = range && translate('summary', range);

  return (
    <FormSection
      title={translate('title')}
      summary={summary}
      hasError={!!markingsError || !!notes.apertures}
      lockedHint={
        isOpticsComplete(focalLength, maxAperture) ? null : translate('locked')
      }
      onLockedClick={() => {
        // The first field that still stops the section.
        const focal = parseFocalLength(focalLength);
        const isFocalValid = focal && focal.focalMaxMm >= focal.focalMinMm;
        form.setFocus(isFocalValid ? 'maxAperture' : 'focalLength');
      }}
    >
      <Field>
        <FieldLabel htmlFor="widestAperture">{translate('widest')}</FieldLabel>
        <Input
          id="widestAperture"
          readOnly
          className="bg-muted/50 font-mono"
          value={widest === null ? '' : `f/${widest}`}
          placeholder={translate('widestPlaceholder')}
        />
        <FieldDescription>{translate('widestHint')}</FieldDescription>
      </Field>

      <SelectField
        control={control}
        name="smallestAperture"
        label={translate('smallest')}
        options={smallestOptions}
        placeholder={translate('smallestPlaceholder')}
        className="w-full font-mono"
        itemClassName="font-mono"
        description={translate('smallestHint')}
        onValueChange={onEdit}
      />

      <SelectField
        control={control}
        name="stopSpacing"
        label={translate('spacing')}
        options={[
          ...selectOptions(STOP_SPACINGS, labels.stopSpacing),
          {
            value: 'custom',
            label: labels.stopSpacing.custom,
            hidden: true,
          },
        ]}
        description={
          spacing === 'custom'
            ? translate('spacingCustomHint')
            : translate('spacingHint')
        }
        onValueChange={onEdit}
      />

      <Field data-invalid={!!markingsError}>
        <FieldLabel id="recordedMarkings">{translate('recorded')}</FieldLabel>
        <div className="min-h-12 border bg-muted/50 p-2">
          {apertures.length === 0 ? (
            <p className="p-1 text-xs text-muted-foreground">
              {translate('none')}
            </p>
          ) : (
            <ul
              ref={chipList}
              aria-labelledby="recordedMarkings"
              className="flex flex-wrap gap-2"
            >
              {apertures.map((value, index) => (
                <li key={value}>
                  <button
                    type="button"
                    aria-label={translate('remove', { stop: `f/${value}` })}
                    className="group/chip flex h-8 items-center gap-1.5 border border-primary/50 bg-primary/10 px-2.5 font-mono text-xs transition-colors hover:border-destructive/50 hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    onClick={() => remove(index)}
                  >
                    f/{value}
                    <IconX
                      aria-hidden
                      className="size-3 text-muted-foreground group-hover/chip:text-destructive"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <FieldDescription>{translate('rebuildHint')}</FieldDescription>
        <p role="status" className="sr-only">
          {announcement}
        </p>
        <ListUndo
          message={undo.offer?.message}
          onUndo={() => {
            if (undo.offer) restore(undo.offer.saved);
            undo.close();
            onEdit();
          }}
        />
        <FieldNote name="apertures" />
        {markingsError && (
          <FieldError>{fieldMessage(markingsError)}</FieldError>
        )}
      </Field>

      <div className="flex flex-col gap-2 border-t pt-4">
        <div className="flex items-center gap-2">
          <Input
            id={ADD_INPUT_ID}
            aria-label={translate('addLabel')}
            aria-invalid={!!addError}
            aria-describedby={addError ? `${ADD_INPUT_ID}-error` : undefined}
            placeholder={translate('addPlaceholder')}
            className="w-56 font-mono"
            value={addText}
            onChange={(event) => {
              setAddText(event.target.value);
              setAddError(null);
            }}
            onKeyDown={(event) => {
              // Enter adds the f-stop here; elsewhere in the form it saves.
              if (event.key !== 'Enter') return;
              event.preventDefault();
              add();
            }}
          />
          <Button type="button" variant="outline" onClick={add}>
            {translate('add')}
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              disabled={
                widest === null || smallest === '' || spacing === 'custom'
              }
              onClick={reset}
            >
              {translate('resetButton')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={apertures.length === 0 && smallest === ''}
              onClick={clear}
            >
              {translate('clear')}
            </Button>
          </div>
        </div>
        {addError && (
          <p id={`${ADD_INPUT_ID}-error`} className="text-xs text-destructive">
            {addError}
          </p>
        )}
      </div>
    </FormSection>
  );
}
