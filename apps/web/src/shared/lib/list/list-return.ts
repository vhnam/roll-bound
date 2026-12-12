// Where the photographer left a list from, so coming back puts them there again.
// shortcut: memory only, like the list query; a reload starts a fresh list.
export type ListReturn = {
  path: string;
  itemId: string | null;
  scrollY: number;
  /** Just added: the list shows it, whatever was filtered before. */
  isNew: boolean;
};

let pending: ListReturn | null = null;
let headingFocusPath: string | null = null;

export function rememberReturn(back: ListReturn) {
  pending = back;
}

/** The return to apply on the list at `path`, once. */
export function takeReturn(path: string) {
  if (pending?.path !== path) return null;
  const back = pending;
  pending = null;
  return back;
}

/** A fresh visit, such as from the sidebar. */
export function forgetReturn() {
  pending = null;
}

export function requestListHeadingFocus(path: string) {
  headingFocusPath = path;
}

export function takeListHeadingFocus(path: string) {
  if (headingFocusPath !== path) return false;
  headingFocusPath = null;
  return true;
}
