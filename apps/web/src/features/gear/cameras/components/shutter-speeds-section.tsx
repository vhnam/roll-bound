import { IconX } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';

import { SpeedInput } from '#/features/gear/cameras/components/speed-input';
import type { CameraForm } from '#/features/gear/cameras/hooks/use-camera-form-save';
import { useCameraLabels } from '#/features/gear/cameras/hooks/use-camera-labels';
import {
  buildSpeeds,
  speedDuration,
  speedRange,
  formatSpeed,
  isRangeInOrder,
  parseSpeed,
  presetSpeeds,
  rebuildSpeeds,
  SPEED_STEPS,
  sortSpeeds,
  suggestSpeeds,
} from '#/features/gear/cameras/lib/shutter-speeds';
import { FormSection, ListUndo, useListUndo } from '#/features/gear/common';

import { CheckboxField } from '#/shared/components/form/checkbox-field';
import { FieldNote, useFieldNotes } from '#/shared/components/form/field-note';
import {
  SelectField,
  selectOptions,
} from '#/shared/components/form/select-field';
import { useFieldMessage } from '#/shared/hooks/use-field-message';

const ADD_INPUT_ID = 'addSpeed';

type ShutterSpeedsSectionProps = {
  form: CameraForm;
  /** Called after a change the form's change event doesn't see (a click). */
  onEdit: () => void;
};

/** The speeds on the camera's dial, and Bulb and Time (spec: Set the shutter speeds, AC5). */
export function ShutterSpeedsSection({
  form,
  onEdit,
}: ShutterSpeedsSectionProps) {
  const translate = useTranslations('cameras.speeds');
  const labels = useCameraLabels();
  const fieldMessage = useFieldMessage();
  const {
    control,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = form;
  const [slowest, fastest, steps, speeds, hasBulb, hasTime] = watch([
    'slowestSpeed',
    'fastestSpeed',
    'speedSteps',
    'shutterSpeeds',
    'hasBulb',
    'hasTime',
  ]);
  const notes = useFieldNotes();
  const [addText, setAddText] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  // The last preset list applied: speeds outside it are the photographer's own.
  // Null when none was applied yet (a new camera, or a saved custom list).
  const [initialPreset] = useState(() => {
    const values = getValues();
    return values.speedSteps !== 'custom' &&
      values.slowestSpeed &&
      values.fastestSpeed
      ? buildSpeeds(values.speedSteps, values.slowestSpeed, values.fastestSpeed)
      : null;
  });
  const lastPreset = useRef<string[] | null>(initialPreset);
  // After a chip is removed: the index of the chip to focus, or the add field.
  const focusIndex = useRef<number | null>(null);
  const chipList = useRef<HTMLUListElement>(null);

  const valuesNow = () => {
    const [shutterSpeeds, slowestSpeed, fastestSpeed, speedSteps, bulb, time] =
      getValues([
        'shutterSpeeds',
        'slowestSpeed',
        'fastestSpeed',
        'speedSteps',
        'hasBulb',
        'hasTime',
      ]);
    return {
      shutterSpeeds,
      slowestSpeed,
      fastestSpeed,
      speedSteps,
      hasBulb: bulb,
      hasTime: time,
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
    defaultValues?.shutterSpeeds,
    defaultValues?.slowestSpeed,
    defaultValues?.fastestSpeed,
    defaultValues?.speedSteps,
    defaultValues?.hasBulb,
    defaultValues?.hasTime,
  ]);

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

  // The range selects offer the chosen steps' values, plus the current endpoints.
  const scale = presetSpeeds(steps === 'custom' ? 'full' : steps);
  const rangeOptions = sortSpeeds([
    ...scale,
    ...[slowest, fastest].filter(Boolean),
  ]).map((speed) => ({ value: speed, label: formatSpeed(speed) }));
  const isReversed =
    !!slowest && !!fastest && !isRangeInOrder(slowest, fastest);
  const rangeError = isReversed
    ? translate('reversed')
    : fieldMessage(errors.fastestSpeed?.message);

  const setSpeeds = (values: string[]) =>
    setValue('shutterSpeeds', values, { shouldDirty: true });

  /** Builds the preset for the range and steps; with keepAdded, keeps the speeds added by hand. */
  function applyPreset(keepAdded: boolean) {
    const values = getValues();
    if (
      values.speedSteps === 'custom' ||
      !values.slowestSpeed ||
      !values.fastestSpeed
    ) {
      return;
    }
    const preset = buildSpeeds(
      values.speedSteps,
      values.slowestSpeed,
      values.fastestSpeed
    );
    // A reversed range keeps the current list; the range shows the error.
    if (!preset) return;
    // From a custom list: speeds outside the chosen steps count as added.
    const oldPreset = lastPreset.current ?? presetSpeeds(values.speedSteps);
    setSpeeds(
      keepAdded
        ? rebuildSpeeds(values.shutterSpeeds, oldPreset, preset)
        : preset
    );
    lastPreset.current = preset;
  }

  /** A new range or steps: Undo brings back a list that was edited by hand. */
  function changeRange() {
    const before = previous.current;
    const isByHand =
      before.shutterSpeeds.length > 0 &&
      (before.speedSteps === 'custom' ||
        String(before.shutterSpeeds) !== String(before.preset));
    applyPreset(true);
    // Several changes in a row: the list from before the first.
    const saved = undo.offer?.saved ?? (isByHand ? before : null);
    if (saved) undo.show(translate('rebuilt'), saved);
    previous.current = { ...valuesNow(), preset: lastPreset.current };
    onEdit();
  }

  function remove(index: number) {
    setSpeeds(speeds.filter((_, position) => position !== index));
    focusIndex.current = index;
    setAnnouncement(
      translate('removed', { speed: formatSpeed(speeds[index]!) })
    );
    onEdit();
  }

  function setOption(field: 'hasBulb' | 'hasTime', label: string) {
    if (getValues(field)) {
      setAddError(translate('alreadyIncluded', { label }));
      return;
    }
    setValue(field, true, { shouldDirty: true });
    setAddText('');
    setAddError(null);
    setAnnouncement(translate('included', { label }));
    onEdit();
  }

  function addSpeed(speed: string) {
    setSpeeds(sortSpeeds([...getValues('shutterSpeeds'), speed]));
    setAddText('');
    setAddError(null);
    setAnnouncement(translate('added', { speed: formatSpeed(speed) }));
    onEdit();
  }

  function add() {
    const text = addText.trim().toLowerCase();
    if (text === 'b') return setOption('hasBulb', translate('bulb'));
    if (text === 't') return setOption('hasTime', translate('time'));
    const parsed = parseSpeed(addText);
    if ('error' in parsed) {
      setAddError(
        parsed.error === 'needsSeconds'
          ? translate('needsSeconds', { example: parsed.example })
          : translate('invalid')
      );
    } else if (speeds.includes(parsed.speed)) {
      setAddError(translate('duplicate', { speed: formatSpeed(parsed.speed) }));
    } else {
      addSpeed(parsed.speed);
    }
  }

  function restore({ preset, ...saved }: Snapshot) {
    lastPreset.current = preset;
    for (const [field, value] of Object.entries(saved)) {
      setValue(field as keyof typeof saved, value as never, {
        shouldDirty: true,
      });
    }
  }

  function reset() {
    const before = { ...valuesNow(), preset: lastPreset.current };
    applyPreset(false);
    if (String(before.shutterSpeeds) !== String(getValues('shutterSpeeds'))) {
      undo.show(translate('reset'), before);
    }
    onEdit();
  }

  function clear() {
    const before = { ...valuesNow(), preset: lastPreset.current };
    restore({
      shutterSpeeds: [],
      slowestSpeed: '',
      fastestSpeed: '',
      speedSteps: 'full',
      hasBulb: false,
      hasTime: false,
      preset: null,
    });
    const count = before.shutterSpeeds.length;
    undo.show(
      count > 0 ? translate('cleared', { count }) : translate('allCleared'),
      before
    );
    onEdit();
  }

  const listError = fieldMessage(
    errors.shutterSpeeds?.message ?? errors.shutterSpeeds?.root?.message
  );
  const parsedAdd = addText.trim() ? parseSpeed(addText) : null;
  const range = speedRange(speeds);
  const summary =
    [
      range && translate('summary', range),
      hasBulb && translate('bulbShort'),
      hasTime && translate('timeShort'),
    ]
      .filter(Boolean)
      .join(', ') || null;

  const rangeSelect = (
    field: 'slowestSpeed' | 'fastestSpeed',
    label: string,
    hint: string
  ) => (
    <SelectField
      control={control}
      name={field}
      label={label}
      options={rangeOptions}
      placeholder={translate('choose')}
      className="w-full font-mono"
      itemClassName="font-mono"
      // A reversed range shows on the fastest speed.
      error={field === 'fastestSpeed' ? rangeError : ''}
      description={hint}
      onValueChange={changeRange}
    />
  );

  return (
    <FormSection
      title={translate('title')}
      summary={summary}
      hasError={
        !!rangeError ||
        !!listError ||
        !!(notes.shutterSpeeds || notes.hasBulb || notes.hasTime)
      }
    >
      <SelectField
        control={control}
        name="speedSteps"
        label={translate('steps')}
        options={[
          ...selectOptions(SPEED_STEPS, labels.speedSteps),
          { value: 'custom', label: labels.speedSteps.custom, hidden: true },
        ]}
        onValueChange={changeRange}
        description={
          steps === 'custom'
            ? translate('stepsCustomHint')
            : translate('stepsHint')
        }
      />

      <div className="grid grid-cols-2 gap-4">
        {rangeSelect(
          'slowestSpeed',
          translate('slowest'),
          translate('slowestHint')
        )}
        {rangeSelect(
          'fastestSpeed',
          translate('fastest'),
          translate('fastestHint')
        )}
      </div>

      <div className="flex gap-6">
        <CheckboxField
          control={control}
          name="hasBulb"
          label={translate('includeBulb')}
          onValueChange={onEdit}
        />
        <CheckboxField
          control={control}
          name="hasTime"
          label={translate('includeTime')}
          onValueChange={onEdit}
        />
      </div>

      <Field data-invalid={!!listError}>
        <FieldLabel id="recordedSpeeds">{translate('recorded')}</FieldLabel>
        <div className="min-h-12 border bg-muted/50 p-2">
          {speeds.length === 0 ? (
            <p className="p-1 text-xs text-muted-foreground">
              {translate('none')}
            </p>
          ) : (
            <ul
              ref={chipList}
              aria-labelledby="recordedSpeeds"
              className="flex flex-wrap gap-2"
            >
              {speeds.map((speed, index) => (
                <li key={speed}>
                  <button
                    type="button"
                    aria-label={translate('remove', {
                      speed: formatSpeed(speed),
                    })}
                    className="group/chip flex h-8 items-center gap-1.5 border border-primary/50 bg-primary/10 px-2.5 font-mono text-xs transition-colors hover:border-destructive/50 hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    onClick={() => remove(index)}
                  >
                    {formatSpeed(speed)}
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
        <FieldNote name="shutterSpeeds" />
        {listError && <FieldError>{listError}</FieldError>}
      </Field>

      <div className="flex flex-col gap-2 border-t pt-4">
        <div className="flex items-center gap-2">
          <SpeedInput
            id={ADD_INPUT_ID}
            text={addText}
            suggestions={suggestSpeeds(addText, speeds, slowest, fastest)}
            isInvalid={!!addError}
            onTextChange={(text) => {
              setAddText(text);
              setAddError(null);
            }}
            onPick={addSpeed}
            onEnter={add}
          />
          <Button type="button" variant="outline" onClick={add}>
            {translate('add')}
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              disabled={
                steps === 'custom' || !slowest || !fastest || isReversed
              }
              onClick={reset}
            >
              {translate('resetButton')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={
                speeds.length === 0 &&
                !slowest &&
                !fastest &&
                !hasBulb &&
                !hasTime
              }
              onClick={clear}
            >
              {translate('clear')}
            </Button>
          </div>
        </div>
        <p
          id={`${ADD_INPUT_ID}-hint`}
          aria-live="polite"
          className={
            addError
              ? 'text-xs text-destructive'
              : 'text-xs text-muted-foreground'
          }
        >
          {addError ??
            (parsedAdd && 'speed' in parsedAdd
              ? translate('adds', speedDuration(parsedAdd.speed))
              : translate('typeBT'))}
        </p>
      </div>
    </FormSection>
  );
}
