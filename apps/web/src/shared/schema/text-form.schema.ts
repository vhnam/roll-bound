import { z } from 'zod';

export const TEXT_MAX_LENGTH = 200;
export const TOO_LONG = `Use ${TEXT_MAX_LENGTH} characters or fewer.`;

// The contract's limit for brand, model, nickname and serial numbers.
export const NOTES_MAX_LENGTH = 2000;

export const requiredText = (message: string) =>
  z.string().trim().min(1, message).max(TEXT_MAX_LENGTH, TOO_LONG);

export const optionalText = z.string().max(TEXT_MAX_LENGTH, TOO_LONG);
