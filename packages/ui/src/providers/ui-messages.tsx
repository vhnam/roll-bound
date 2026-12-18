'use client';

import { createContext, type PropsWithChildren, useContext } from 'react';

/**
 * The built-in text of the shared components (screen-reader names, hints). English is the
 * default, so Storybook and any app without a provider work as before. The web app passes its
 * translation of the same shape (the `ui` messages) to `UiMessagesProvider`.
 */
export const DEFAULT_UI_MESSAGES = {
  loading: 'Loading',
  close: 'Close',
  closeToast: 'Close toast',
  toggleSidebar: 'Toggle Sidebar',
  sidebarTitle: 'Sidebar',
  sidebarDescription: 'Displays the mobile sidebar.',
  breadcrumb: 'Breadcrumb',
  breadcrumbMore: 'More',
  pagination: 'Pagination',
  previousPage: 'Go to previous page',
  nextPage: 'Go to next page',
  previous: 'Previous',
  next: 'Next',
  morePages: 'More pages',
  noMatches: 'No matches',
};

export type UiMessages = typeof DEFAULT_UI_MESSAGES;

const UiMessagesContext = createContext(DEFAULT_UI_MESSAGES);

export function UiMessagesProvider({
  messages,
  children,
}: PropsWithChildren<{ messages: UiMessages }>) {
  return (
    <UiMessagesContext.Provider value={messages}>
      {children}
    </UiMessagesContext.Provider>
  );
}

export const useUiMessages = () => useContext(UiMessagesContext);
