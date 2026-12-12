import { IconX } from '@tabler/icons-react';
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

import {
  isOpticsComplete,
  parseFStop,
  presetMarkings,
  rebuildMarkings,
  smallestApertureChoices,
  sortMarkings,
  STOP_SPACING_LABELS,
  type StopSpacing,
  STOP_SPACINGS,
  summarizeMarkings,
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
import { useListMessage } from '#/shared/hooks/use-list-message';

import { FormSection } from './form-section';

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
  stopSpacing: StopSpacing;
}) {
  const widest = widestOf(maxAperture);
  return widest === null || smallestAperture === ''
    ? null
    : presetMarkings(widest, Number(smallestAperture), stopSpacing);
}

/** The fields of a standalone or built-in lens that the markings read and write. */
export type MarkingsFields = {
  focalLength: string;
  maxAperture: string;
  smallestAperture: string;
  stopSpacing: StopSpacing;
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
  const smallestOptions = (
    widest === null ? [] : smallestApertureChoices(widest)
  ).map((value) => ({ value: String(value), label: `f/${value}` }));

  const messages = useListMessage();
  const notes = useFieldNotes();
  const [addText, setAddText] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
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
  const applyPresetRef = useRef(applyPreset);
  useEffect(() => {
    applyPresetRef.current = applyPreset;
  });

  // A new maximum aperture, smallest aperture or spacing rebuilds the preset.
  useEffect(
    () =>
      form.subscribe({
        name: ['maxAperture', 'smallestAperture', 'stopSpacing'],
        exact: true,
        formState: { values: true },
        callback: () => applyPresetRef.current(true),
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
    onEdit();
  }

  function add() {
    const value = parseFStop(addText);
    if (value === null) {
      setAddError('Enter an f-number such as f/2.4.');
    } else if (widest !== null && value < widest) {
      setAddError(
        `f/${value} is wider than the maximum aperture, f/${widest}.`
      );
    } else if (apertures.includes(value)) {
      setAddError(`f/${value} is already recorded.`);
    } else {
      setMarkings(sortMarkings([...apertures, value]));
      setAddText('');
      setAddError(null);
      onEdit();
    }
  }

  function restore(saved: {
    apertures: number[];
    smallestAperture: string;
    stopSpacing: StopSpacing;
    preset: number[];
  }) {
    // Markings and preset first: the range's rebuild below then gives the same list.
    lastPreset.current = saved.preset;
    setMarkings(saved.apertures);
    setValue('smallestAperture', saved.smallestAperture, { shouldDirty: true });
    setValue('stopSpacing', saved.stopSpacing, { shouldDirty: true });
    setMarkings(saved.apertures);
  }

  function clear() {
    const values = getValues();
    const saved = {
      apertures: values.apertures,
      smallestAperture: values.smallestAperture,
      stopSpacing: values.stopSpacing,
      preset: lastPreset.current,
    };
    restore({
      apertures: [],
      smallestAperture: '',
      stopSpacing: 'full',
      preset: [],
    });
    onEdit();
    messages.show({
      title: 'Aperture markings cleared.',
      action: {
        label: 'Undo clear',
        onClick: () => {
          restore(saved);
          messages.close();
          onEdit();
        },
      },
    });
  }

  const markingsError =
    errors.apertures?.message ?? errors.apertures?.root?.message;

  return (
    <FormSection
      title="Aperture markings (optional)"
      summary={summarizeMarkings(apertures)}
      hasError={!!markingsError || !!notes.apertures}
      lockedHint={
        isOpticsComplete(focalLength, maxAperture)
          ? null
          : 'Enter the focal length and maximum aperture first'
      }
      onLockedClick={() => {
        // The first field that still stops the section.
        const focal = parseFocalLength(focalLength);
        const isFocalValid = focal && focal.focalMaxMm >= focal.focalMinMm;
        form.setFocus(isFocalValid ? 'maxAperture' : 'focalLength');
      }}
    >
      <Field>
        <FieldLabel htmlFor="widestAperture">Widest aperture</FieldLabel>
        <Input
          id="widestAperture"
          readOnly
          className="bg-muted/50 font-mono"
          value={widest === null ? '' : `f/${widest}`}
          placeholder="Enter the maximum aperture first"
        />
        <FieldDescription>From the maximum aperture.</FieldDescription>
      </Field>

      <SelectField
        control={control}
        name="smallestAperture"
        label="Smallest aperture"
        options={smallestOptions}
        placeholder="e.g. f/16"
        className="w-full font-mono"
        itemClassName="font-mono"
        description="The largest f-number on the ring."
        onValueChange={onEdit}
      />

      <SelectField
        control={control}
        name="stopSpacing"
        label="Stop spacing"
        options={selectOptions(STOP_SPACINGS, STOP_SPACING_LABELS)}
        description="The ring's click stops."
        onValueChange={onEdit}
      />

      <Field data-invalid={!!markingsError}>
        <FieldLabel id="recordedMarkings">Recorded markings</FieldLabel>
        <div className="min-h-12 border bg-muted/50 p-2">
          {apertures.length === 0 ? (
            <p className="p-1 text-xs text-muted-foreground">
              None yet. Choose the smallest aperture, or add an f-stop.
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
                    aria-label={`Remove f/${value}`}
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
        <FieldDescription>
          Changing the range or spacing updates the markings. F-stops you added
          stay if they still fit, and ones you removed stay removed. Reset
          brings back the full preset.
        </FieldDescription>
        <FieldNote name="apertures" />
        {markingsError && <FieldError>{markingsError}</FieldError>}
      </Field>

      <div className="flex flex-col gap-2 border-t pt-4">
        <div className="flex items-center gap-2">
          <Input
            id={ADD_INPUT_ID}
            aria-label="Add an f-stop"
            aria-invalid={!!addError}
            aria-describedby={addError ? `${ADD_INPUT_ID}-error` : undefined}
            placeholder="Add f-stop (e.g. f/2.4)"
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
            Add
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              disabled={widest === null || smallest === ''}
              onClick={() => {
                applyPreset(false);
                onEdit();
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={apertures.length === 0 && smallest === ''}
              onClick={clear}
            >
              Clear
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
