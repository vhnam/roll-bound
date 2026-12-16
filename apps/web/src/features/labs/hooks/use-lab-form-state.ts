import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
  labFieldErrors,
  labFormSchema,
  type LabFormValues,
} from '#/features/labs/schema/lab-form.schema';

import { useFormSaveMessage } from '#/shared/hooks/use-form-save-message';

export function useLabFormState(defaultValues: LabFormValues) {
  const form = useForm<LabFormValues>({
    resolver: zodResolver(labFormSchema),
    defaultValues,
  });
  return { form, ...useFormSaveMessage(form, labFieldErrors) };
}
