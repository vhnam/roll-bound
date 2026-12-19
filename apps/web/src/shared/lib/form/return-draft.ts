// A form kept in this tab while the photographer adds something for it on another screen.
// The account is part of the key: another account can neither read nor overwrite it.
const keyOf = (accountId: string, form: string) =>
  `return-draft:${accountId}:${form}`;

const RESUME_PARAM = 'resumeRoll';
// What an add screen adds to the return URL: it must not outlive the visit that carried it.
const ADDED_PARAMS = ['filmStockId', 'cameraId', 'labId', 'scannerId'] as const;

/** The add screen at `screen`, told where to return. */
export const addScreenUrl = (screen: string, returnTo: string) =>
  `${screen}?returnToRoll=${encodeURIComponent(returnTo)}`;

/** Back to the form that left, with what was added for it. */
export const returnUrl = (
  returnTo: string,
  added: Partial<Record<(typeof ADDED_PARAMS)[number], string>> = {}
) => `${returnTo}?${new URLSearchParams({ [RESUME_PARAM]: '1', ...added })}`;

export const isResuming = (params: { has: (name: string) => boolean }) =>
  params.has(RESUME_PARAM);

/** `form` names the originating form: its path, prefixed when a screen has several. Call it as you leave: the current history entry
 * becomes the return URL, so browser Back restores too. Throws when the tab cannot store it. */
export function saveReturnDraft(
  accountId: string,
  form: string,
  draft: unknown
) {
  sessionStorage.setItem(keyOf(accountId, form), JSON.stringify(draft));
  const url = new URL(window.location.href);
  url.searchParams.set(RESUME_PARAM, '1');
  for (const name of ADDED_PARAMS) url.searchParams.delete(name);
  window.history.replaceState(null, '', url);
}

/** The account's draft of `form`, once. */
export function takeReturnDraft<Draft>(accountId: string, form: string) {
  const saved = sessionStorage.getItem(keyOf(accountId, form));
  if (!saved) return null;
  sessionStorage.removeItem(keyOf(accountId, form));
  return JSON.parse(saved) as Draft;
}
