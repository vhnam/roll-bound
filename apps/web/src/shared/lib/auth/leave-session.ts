let leaving = false;

/** Ends this tab's use of the session: a full page load of `url`, which drops every in-memory cache of the account. */
export function leaveSession(url: string) {
  leaving = true;
  // Back can restore this page as it was: it must follow the session again.
  window.addEventListener('pageshow', () => (leaving = false), { once: true });
  window.location.assign(url);
}

/** True while leaveSession's page load is under way. */
export const isLeavingSession = () => leaving;
