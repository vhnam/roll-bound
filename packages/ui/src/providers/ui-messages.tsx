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
  richTextFormatting: 'Formatting',
  richTextUndo: 'Undo',
  richTextRedo: 'Redo',
  richTextHeading1: 'Heading 1',
  richTextHeading2: 'Heading 2',
  richTextHeading3: 'Heading 3',
  richTextBold: 'Bold',
  richTextItalic: 'Italic',
  richTextStrikethrough: 'Strikethrough',
  richTextInlineCode: 'Inline code',
  richTextBulletList: 'Bullet list',
  richTextNumberedList: 'Numbered list',
  richTextQuote: 'Quote',
  richTextCodeBlock: 'Code block',
  richTextDivider: 'Divider',
  richTextLink: 'Link',
  richTextLinkUrl: 'Link URL',
  richTextApply: 'Apply',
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
