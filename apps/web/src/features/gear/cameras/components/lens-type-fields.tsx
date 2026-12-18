import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { UNKNOWN_MOUNT } from '#/features/gear/cameras/constants/cameras.constants';
import type { CameraForm } from '#/features/gear/cameras/hooks/use-camera-form-save';
import { useCameraLabels } from '#/features/gear/cameras/hooks/use-camera-labels';
import type { Camera } from '#/features/gear/cameras/queries';
import { ApertureMarkingsSection, OpticsInputs } from '#/features/gear/common';
import { type Mount, mountOptions } from '#/features/gear/mounts';

import { InputField } from '#/shared/components/form/input-field';
import { RadioCardField } from '#/shared/components/form/radio-card-field';
import { SearchSelectField } from '#/shared/components/form/search-select-field';
import { useFieldMessage } from '#/shared/hooks/use-field-message';

type LensTypeFieldsProps = {
  form: CameraForm;
  mounts: UseQueryResult<Mount[]>;
  /** The saved camera on an Edit screen, for the warning before a type change. */
  savedCamera: Camera | null;
  onEdit: () => void;
};

/** Lens type, then the mount or the built-in lens (spec: AC2, AC3, AC4). */
export function LensTypeFields({
  form,
  mounts,
  savedCamera,
  onEdit,
}: LensTypeFieldsProps) {
  const translate = useTranslations('cameras.lensFields');
  const labels = useCameraLabels();
  const { control, watch } = form;
  const lensType = watch('lensType');

  // A saved camera loses the other type's details on save (AC4).
  const typeWarning =
    savedCamera && lensType && lensType !== savedCamera.lensType
      ? savedCamera.lensType === 'fixed'
        ? translate('removeBuiltIn')
        : translate('removeMount', { mount: labels.lens(savedCamera) })
      : null;

  return (
    <>
      <RadioCardField
        control={control}
        name="lensType"
        label={translate('lensType')}
        options={(['interchangeable', 'fixed'] as const).map((type) => ({
          value: type,
          label: labels.lensType[type],
          hint: translate(`hint.${type}`),
        }))}
        notice={
          typeWarning && (
            <p className="text-xs text-destructive">{typeWarning}</p>
          )
        }
        onValueChange={onEdit}
      />

      {lensType === 'interchangeable' && (
        <MountField form={form} mounts={mounts} onEdit={onEdit} />
      )}
      {lensType === 'fixed' && (
        <BuiltInLensFields form={form} onEdit={onEdit} />
      )}
    </>
  );
}

type MountFieldProps = Omit<LensTypeFieldsProps, 'savedCamera'>;

function MountField({ form, mounts, onEdit }: MountFieldProps) {
  const translate = useTranslations('cameras.lensFields');
  const fieldMessage = useFieldMessage();
  const {
    control,
    formState: { errors },
  } = form;
  const options = mountOptions(mounts.data ?? [], UNKNOWN_MOUNT, {
    unknown: translate('unknownMount'),
    notListed: translate('notListed'),
  });
  const error = fieldMessage(errors.mountId?.message);

  return (
    <div className="border border-primary/30 bg-primary/5 p-4">
      <SearchSelectField
        control={control}
        name="mountId"
        label={translate('mount')}
        options={options}
        noMatchText={translate('noMatchingMount')}
        placeholder={
          mounts.isPending
            ? translate('loadingMounts')
            : translate('searchMounts')
        }
        disabled={!mounts.data}
        required
        className="w-full bg-background"
        error={error}
        onValueChange={onEdit}
        descriptionClassName={mounts.isError ? 'text-destructive' : undefined}
        description={
          mounts.isError ? (
            <>
              {translate('loadMountsFailed')}{' '}
              <button
                type="button"
                className="underline"
                onClick={() => void mounts.refetch()}
              >
                {translate('retry')}
              </button>
            </>
          ) : (
            translate('mountHint')
          )
        }
      />
    </div>
  );
}

type BuiltInLensFieldsProps = {
  form: CameraForm;
  onEdit: () => void;
};

function BuiltInLensFields({ form, onEdit }: BuiltInLensFieldsProps) {
  const translate = useTranslations('cameras.lensFields');
  const { control } = form;

  return (
    <div className="flex flex-col gap-4 border border-primary/30 bg-primary/5 p-4">
      <div className="border-b pb-3">
        <h3 className="font-heading text-sm font-medium">
          {translate('builtInTitle')}
        </h3>
        <p className="text-xs text-muted-foreground">
          {translate('builtInHint')}
        </p>
      </div>

      <InputField
        control={control}
        name="builtInLensName"
        label={translate('builtInName')}
        placeholder={translate('builtInNamePlaceholder')}
        className="bg-background"
        aria-required
      />

      <OpticsInputs form={form} inputClassName="bg-background" />

      <InputField
        control={control}
        name="lensSerialNumber"
        label={translate('lensSerial')}
        placeholder={translate('lensSerialPlaceholder')}
        className="bg-background font-mono"
        description={translate('lensSerialHint')}
      />

      <ApertureMarkingsSection form={form} onEdit={onEdit} />
    </div>
  );
}
