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
  pickDate: 'Pick a date',
  clearDate: 'Clear date',
  today: 'Today',
  // The language of the calendar's month and day names: "en" or "vi".
  dateLocale: 'en',
  formatting: 'Formatting',
  undo: 'Undo',
  redo: 'Redo',
  heading1: 'Heading 1',
  heading2: 'Heading 2',
  heading3: 'Heading 3',
  bold: 'Bold',
  italic: 'Italic',
  strikethrough: 'Strikethrough',
  inlineCode: 'Inline code',
  bulletList: 'Bullet list',
  numberedList: 'Numbered list',
  quote: 'Quote',
  codeBlock: 'Code block',
  divider: 'Divider',
  link: 'Link',
  linkUrl: 'Link URL',
  apply: 'Apply',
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
