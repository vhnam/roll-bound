import { IconX } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { Controller } from 'react-hook-form';

import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@roll-bound/ui/components/select';

import type { CameraForm } from '#/features/gear/cameras/hooks/use-camera-form-save';
import {
  buildSpeeds,
  describeSpeed,
  formatSpeed,
  isRangeInOrder,
  parseSpeed,
  presetSpeeds,
  rebuildSpeeds,
  SPEED_STEPS,
  SPEED_STEPS_LABELS,
  sortSpeeds,
  type SpeedStepsValue,
  summarizeSpeeds,
} from '#/features/gear/cameras/lib/shutter-speeds';
import { FormSection } from '#/features/gear/common';
import { useListMessage } from '#/shared/hooks/use-list-message';

const ADD_INPUT_ID = 'addSpeed';

type RangeField = 'slowestSpeed' | 'fastestSpeed' | 'speedSteps';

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
  const {
    control,
    register,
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
  const messages = useListMessage();
  const [addText, setAddText] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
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
  const rangeItems = Object.fromEntries(
    sortSpeeds([...scale, ...[slowest, fastest].filter(Boolean)]).map(
      (speed) => [speed, formatSpeed(speed)]
    )
  );
  const isReversed =
    !!slowest && !!fastest && !isRangeInOrder(slowest, fastest);
  const rangeError = isReversed
    ? 'Choose a fastest speed shorter than the slowest.'
    : errors.fastestSpeed?.message;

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

  function changeRange(field: RangeField, value: string) {
    setValue(field, value as never, {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    });
    applyPreset(true);
    onEdit();
  }

  function remove(index: number) {
    setSpeeds(speeds.filter((_, position) => position !== index));
    focusIndex.current = index;
    onEdit();
  }

  function setOption(field: 'hasBulb' | 'hasTime', label: string) {
    if (getValues(field)) {
      setAddError(`${label} is already included.`);
      return;
    }
    setValue(field, true, { shouldDirty: true });
    setAddText('');
    setAddError(null);
    onEdit();
  }

  function add() {
    const text = addText.trim().toLowerCase();
    if (text === 'b') return setOption('hasBulb', 'Bulb (B)');
    if (text === 't') return setOption('hasTime', 'Time (T)');
    const parsed = parseSpeed(addText);
    if ('error' in parsed) {
      setAddError(parsed.error);
    } else if (speeds.includes(parsed.speed)) {
      setAddError(`${formatSpeed(parsed.speed)} is already recorded.`);
    } else {
      setSpeeds(sortSpeeds([...speeds, parsed.speed]));
      setAddText('');
      setAddError(null);
      onEdit();
    }
  }

  function restore(saved: {
    shutterSpeeds: string[];
    slowestSpeed: string;
    fastestSpeed: string;
    speedSteps: SpeedStepsValue;
    hasBulb: boolean;
    hasTime: boolean;
    preset: string[] | null;
  }) {
    const { preset, ...values } = saved;
    lastPreset.current = preset;
    for (const [field, value] of Object.entries(values)) {
      setValue(field as keyof typeof values, value as never, {
        shouldDirty: true,
      });
    }
  }

  function clear() {
    const values = getValues();
    const saved = {
      shutterSpeeds: values.shutterSpeeds,
      slowestSpeed: values.slowestSpeed,
      fastestSpeed: values.fastestSpeed,
      speedSteps: values.speedSteps,
      hasBulb: values.hasBulb,
      hasTime: values.hasTime,
      preset: lastPreset.current,
    };
    restore({
      shutterSpeeds: [],
      slowestSpeed: '',
      fastestSpeed: '',
      speedSteps: 'full',
      hasBulb: false,
      hasTime: false,
      preset: null,
    });
    onEdit();
    messages.show({
      title: `${speeds.length} ${speeds.length === 1 ? 'speed' : 'speeds'} cleared.`,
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

  const listError =
    errors.shutterSpeeds?.message ?? errors.shutterSpeeds?.root?.message;
  const parsedAdd = addText.trim() ? parseSpeed(addText) : null;

  const rangeSelect = (
    field: 'slowestSpeed' | 'fastestSpeed',
    label: string,
    hint: string
  ) => (
    <Field data-invalid={field === 'fastestSpeed' && !!rangeError}>
      <FieldLabel htmlFor={field}>{label}</FieldLabel>
      <Controller
        name={field}
        control={control}
        render={({ field: input }) => (
          <Select
            items={rangeItems}
            value={input.value || null}
            onValueChange={(value) => changeRange(field, value ?? '')}
          >
            <SelectTrigger
              id={field}
              ref={input.ref}
              className="w-full font-mono"
              aria-invalid={field === 'fastestSpeed' && !!rangeError}
              onBlur={input.onBlur}
            >
              <SelectValue placeholder="Choose a speed" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(rangeItems).map(([value, text]) => (
                <SelectItem key={value} value={value} className="font-mono">
                  {text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      <FieldDescription>{hint}</FieldDescription>
      {field === 'fastestSpeed' && rangeError && (
        <FieldError>{rangeError}</FieldError>
      )}
    </Field>
  );

  return (
    <FormSection
      title="Shutter speeds (optional)"
      summary={summarizeSpeeds(speeds, hasBulb, hasTime)}
      hasError={!!rangeError || !!listError}
    >
      <div className="grid grid-cols-2 gap-4">
        {rangeSelect(
          'slowestSpeed',
          'Slowest speed',
          'Longest timed exposure.'
        )}
        {rangeSelect(
          'fastestSpeed',
          'Fastest speed',
          'Top mechanical or electronic speed.'
        )}
      </div>

      <Field>
        <FieldLabel htmlFor="speedSteps">Dial steps</FieldLabel>
        <Controller
          name="speedSteps"
          control={control}
          render={({ field }) => (
            <Select
              items={SPEED_STEPS_LABELS}
              value={field.value}
              onValueChange={(value) => {
                if (value) changeRange('speedSteps', value);
              }}
            >
              <SelectTrigger
                id="speedSteps"
                ref={field.ref}
                className="w-full"
                onBlur={field.onBlur}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPEED_STEPS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {SPEED_STEPS_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <FieldDescription>
          {steps === 'custom'
            ? 'This list matches no preset. Choose steps to rebuild it; speeds you added stay.'
            : 'The spacing of the dial’s click stops.'}
        </FieldDescription>
      </Field>

      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            {...register('hasBulb', { onChange: onEdit })}
          />
          Include Bulb (B)
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            {...register('hasTime', { onChange: onEdit })}
          />
          Include Time (T)
        </label>
      </div>

      <Field data-invalid={!!listError}>
        <FieldLabel id="recordedSpeeds">Recorded speeds</FieldLabel>
        <div className="min-h-12 border bg-muted/50 p-2">
          {speeds.length === 0 ? (
            <p className="p-1 text-xs text-muted-foreground">
              None yet. Choose the slowest and fastest speeds, or add a speed.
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
                    aria-label={`Remove ${formatSpeed(speed)}`}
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
        <FieldDescription>
          Changing the range or steps rebuilds the list and keeps speeds you
          added. Reset brings back the preset alone.
        </FieldDescription>
        {listError && <FieldError>{listError}</FieldError>}
      </Field>

      <div className="flex flex-col gap-2 border-t pt-4">
        <div className="flex items-center gap-2">
          <Input
            id={ADD_INPUT_ID}
            aria-label="Add a speed"
            aria-invalid={!!addError}
            aria-describedby={`${ADD_INPUT_ID}-hint`}
            placeholder="Add speed (e.g. 1/160 or 0.7s)"
            className="w-64 font-mono"
            value={addText}
            onChange={(event) => {
              setAddText(event.target.value);
              setAddError(null);
            }}
            onKeyDown={(event) => {
              // Enter adds the speed here; elsewhere in the form it saves.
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
              disabled={
                steps === 'custom' || !slowest || !fastest || isReversed
              }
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
              disabled={
                speeds.length === 0 &&
                !slowest &&
                !fastest &&
                !hasBulb &&
                !hasTime
              }
              onClick={clear}
            >
              Clear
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
              ? `Adds ${describeSpeed(parsedAdd.speed)}.`
              : 'Type B or T to include Bulb or Time.')}
        </p>
      </div>
    </FormSection>
  );
}
