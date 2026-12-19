// A form kept in this tab while the photographer adds something for it on another screen.
// The account is part of the key: another account can neither read nor overwrite it.
const keyOf = (accountId: string, form: string) =>
  `return-draft:${accountId}:${form}`;

/** `form` names the originating form: its path, prefixed when a screen has several. Throws when the tab cannot store it. */
export function saveReturnDraft(
  accountId: string,
  form: string,
  draft: unknown
) {
  sessionStorage.setItem(keyOf(accountId, form), JSON.stringify(draft));
}

/** The account's draft of `form`, once. */
export function takeReturnDraft<Draft>(accountId: string, form: string) {
  const saved = sessionStorage.getItem(keyOf(accountId, form));
  if (!saved) return null;
  sessionStorage.removeItem(keyOf(accountId, form));
  return JSON.parse(saved) as Draft;
}
