import { type UseFormReturn } from 'react-hook-form';

import type { OpticsFields } from '#/features/gear/common/schema/gear-form';

import { InputField } from '#/shared/components/form/input-field';

type OpticsInputsProps<Values extends OpticsFields, Context, Output> = {
  form: UseFormReturn<Values, Context, Output>;
  inputClassName?: string;
};

/** Focal length and maximum aperture, as typed. */
export function OpticsInputs<Values extends OpticsFields, Context, Output>({
  form,
  inputClassName = '',
}: OpticsInputsProps<Values, Context, Output>) {
  // shortcut: one cast, as in OwnershipSection; RHF's types can't express the constraint.
  const { control } = form as unknown as UseFormReturn<OpticsFields>;

  return (
    <div className="grid grid-cols-2 gap-4">
      <InputField
        control={control}
        name="focalLength"
        label="Focal length (mm)"
        placeholder="50 or 35-70"
        description="Prime: 50. Zoom: 35-70."
        className={`font-mono ${inputClassName}`}
        aria-required
      />
      <InputField
        control={control}
        name="maxAperture"
        label="Maximum aperture"
        placeholder="1.8 or 3.5-4.5"
        description="One value: 2.8. Variable: 3.5-4.5."
        className={`font-mono ${inputClassName}`}
        aria-required
      />
    </div>
  );
}
