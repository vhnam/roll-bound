import { DEFAULT_LANGUAGE, type Language, LANGUAGES } from './language';

/** The language last chosen in this browser, for screens with no signed-in account. */
export const LANGUAGE_COOKIE = 'roll_bound.language';

const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((language) => language === value);

/** The best of ours in an Accept-Language header: highest q first, the header's order on a tie. */
function fromAcceptLanguage(header: string): Language | undefined {
  return header
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';');
      const qualityParam = params.find((param) =>
        param.trim().startsWith('q=')
      );
      return {
        language: tag.trim().toLowerCase().split('-')[0],
        quality: qualityParam ? Number(qualityParam.trim().slice(2)) : 1,
        index,
      };
    })
    .filter(({ language, quality }) => isLanguage(language) && quality > 0)
    .sort(
      (first, second) =>
        second.quality - first.quality || first.index - second.index
    )
    .map(({ language }) => language as Language)[0];
}

/**
 * The language to render: the account's, else the one this browser used last (cookie),
 * else what the browser asks for, else English (spec-language.md).
 */
export function resolveLanguage({
  account,
  cookie,
  acceptLanguage,
}: {
  account?: string | null;
  cookie?: string;
  acceptLanguage?: string | null;
}): Language {
  if (isLanguage(account)) return account;
  if (isLanguage(cookie)) return cookie;
  return (
    (acceptLanguage ? fromAcceptLanguage(acceptLanguage) : undefined) ??
    DEFAULT_LANGUAGE
  );
}
