import { z } from 'zod';

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@roll-bound/contracts';

// The messages are keys of the `validation` messages: a field shows them translated
// (useFieldMessage). The limits match the contracts' passwordSchema, which the api applies.
export const passwordFormSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, 'validation.passwordMin')
  .max(PASSWORD_MAX_LENGTH, 'validation.passwordMax');
