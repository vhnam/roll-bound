import { z } from 'zod';

// The languages of the web app (spec-language.md). `en` is the fallback.
export const LANGUAGES = ['en', 'vi'] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'en';

/** PUT /api/account/language: the caller's own language. */
export const setLanguageSchema = z.object({ language: z.enum(LANGUAGES) });

export type SetLanguage = z.infer<typeof setLanguageSchema>;
