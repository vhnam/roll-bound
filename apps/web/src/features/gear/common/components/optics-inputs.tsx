import { useTranslations } from 'next-intl';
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
  const translate = useTranslations('gear.optics');
  // shortcut: one cast, as in OwnershipSection; RHF's types can't express the constraint.
  const { control } = form as unknown as UseFormReturn<OpticsFields>;

  return (
    <div className="grid grid-cols-2 gap-4">
      <InputField
        control={control}
        name="focalLength"
        label={translate('focalLength')}
        placeholder={translate('focalPlaceholder')}
        description={translate('focalHint')}
        className={`font-mono ${inputClassName}`}
        aria-required
      />
      <InputField
        control={control}
        name="maxAperture"
        label={translate('maxAperture')}
        placeholder={translate('aperturePlaceholder')}
        description={translate('apertureHint')}
        className={`font-mono ${inputClassName}`}
        aria-required
      />
    </div>
  );
}
