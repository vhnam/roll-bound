import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import {
  scannerFieldErrors,
  scannerFormSchema,
  type ScannerFormValues,
} from '#/features/scanners/schema/scanner-form.schema';

import { useFormSaveMessage } from '#/shared/hooks/use-form-save-message';

export function useScannerFormState(defaultValues: ScannerFormValues) {
  const form = useForm<ScannerFormValues>({
    resolver: zodResolver(scannerFormSchema),
    defaultValues,
  });
  return { form, ...useFormSaveMessage(form, scannerFieldErrors) };
}
