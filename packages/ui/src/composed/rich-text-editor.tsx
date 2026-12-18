'use client';

import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBlockquote,
  IconBold,
  IconCode,
  IconH1,
  IconH2,
  IconH3,
  IconItalic,
  IconLink,
  IconList,
  IconListNumbers,
  IconSeparator,
  IconSourceCode,
  IconStrikethrough,
} from '@tabler/icons-react';
import type { ChainedCommands, Editor } from '@tiptap/core';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import { EditorContent, useEditor } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { cn } from 'cn';
import { Fragment, useEffect, useState } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import { Input } from '@roll-bound/ui/components/input';
import { Separator } from '@roll-bound/ui/components/separator';
import {
  type UiMessages,
  useUiMessages,
} from '@roll-bound/ui/providers/ui-messages';

type ToolbarItem = {
  /** A key of the UI messages. */
  label: keyof UiMessages;
  Icon: typeof IconBold;
  command: (chain: ChainedCommands) => ChainedCommands;
  /** Arguments of `editor.isActive`. Absent for actions that are not toggles. */
  active?: [name: string, attributes?: Record<string, unknown>];
};

const headingItem = (level: 1 | 2 | 3, Icon: ToolbarItem['Icon']) => ({
  label: `richTextHeading${level}` as const,
  Icon,
  command: (chain: ChainedCommands) => chain.toggleHeading({ level }),
  active: ['heading', { level }] as ToolbarItem['active'],
});

// Markdown has no underline, color or alignment, so the toolbar has none.
const toolbarGroups: ToolbarItem[][] = [
  [
    {
      label: 'richTextUndo',
      Icon: IconArrowBackUp,
      command: (chain) => chain.undo(),
    },
    {
      label: 'richTextRedo',
      Icon: IconArrowForwardUp,
      command: (chain) => chain.redo(),
    },
  ],
  [headingItem(1, IconH1), headingItem(2, IconH2), headingItem(3, IconH3)],
  [
    {
      label: 'richTextBold',
      Icon: IconBold,
      command: (chain) => chain.toggleBold(),
      active: ['bold'],
    },
    {
      label: 'richTextItalic',
      Icon: IconItalic,
      command: (chain) => chain.toggleItalic(),
      active: ['italic'],
    },
    {
      label: 'richTextStrikethrough',
      Icon: IconStrikethrough,
      command: (chain) => chain.toggleStrike(),
      active: ['strike'],
    },
    {
      label: 'richTextInlineCode',
      Icon: IconCode,
      command: (chain) => chain.toggleCode(),
      active: ['code'],
    },
  ],
  [
    {
      label: 'richTextBulletList',
      Icon: IconList,
      command: (chain) => chain.toggleBulletList(),
      active: ['bulletList'],
    },
    {
      label: 'richTextNumberedList',
      Icon: IconListNumbers,
      command: (chain) => chain.toggleOrderedList(),
      active: ['orderedList'],
    },
    {
      label: 'richTextQuote',
      Icon: IconBlockquote,
      command: (chain) => chain.toggleBlockquote(),
      active: ['blockquote'],
    },
    {
      label: 'richTextCodeBlock',
      Icon: IconSourceCode,
      command: (chain) => chain.toggleCodeBlock(),
      active: ['codeBlock'],
    },
    {
      label: 'richTextDivider',
      Icon: IconSeparator,
      command: (chain) => chain.setHorizontalRule(),
    },
  ],
];

const notesToolbar: ToolbarItem[][] = [
  [...toolbarGroups[2]!.slice(0, 2), ...toolbarGroups[3]!.slice(0, 2)],
];

// An empty URL removes the link. Tiptap refuses unsafe schemes such as `javascript:`.
function applyLink(editor: Editor, url: string) {
  const chain = editor.chain().focus().extendMarkRange('link');
  if (!url) {
    chain.unsetLink().run();
    return;
  }
  const href = /^([a-z][a-z\d+.-]*:|[/#])/i.test(url) ? url : `https://${url}`;
  // `insertContent` below does not check the URL itself.
  if (!editor.can().setLink({ href })) return;
  if (editor.state.selection.empty && !editor.isActive('link')) {
    chain
      .insertContent({
        type: 'text',
        text: url,
        marks: [{ type: 'link', attrs: { href } }],
      })
      .run();
    return;
  }
  chain.setLink({ href }).run();
}

// How the Markdown blocks look, in the editor and in the view.
const CONTENT_STYLES =
  '[&_.ProseMirror>*+*]:mt-2 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-2.5 [&_blockquote]:text-muted-foreground [&_code]:bg-muted [&_code]:font-mono [&_h1]:text-lg [&_h1,&_h2,&_h3]:font-medium [&_h2]:text-base [&_h3]:text-sm [&_hr]:border-border [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:bg-muted [&_pre]:p-2 [&_pre_code]:bg-transparent [&_ul]:list-disc [&_ul]:pl-5';

// An empty document serializes to a non-empty string, which would pass "required" checks.
const toMarkdown = (editor: Editor) =>
  editor.isEmpty ? '' : editor.getMarkdown().trimEnd();

type RichTextEditorProps = {
  /** Markdown. */
  value: string;
  onChange: (markdown: string) => void;
  onBlur?: () => void;
  /** Read once, when the editor mounts. */
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  /** Limit the editor to the formatting allowed for gear notes. */
  variant?: 'full' | 'notes';
};

function RichTextEditor({
  value,
  onChange,
  onBlur,
  placeholder,
  disabled = false,
  className,
  variant = 'full',
  ...attributes
}: RichTextEditorProps) {
  const messages = useUiMessages();
  const isNotes = variant === 'notes';
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        underline: false,
        listKeymap: isNotes ? false : {},
        link: isNotes ? false : { openOnClick: false },
        heading: isNotes ? false : {},
        code: isNotes ? false : {},
        codeBlock: isNotes ? false : {},
        blockquote: isNotes ? false : {},
        horizontalRule: isNotes ? false : {},
        strike: isNotes ? false : {},
      }),
      Markdown,
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    contentType: 'markdown',
    editable: !disabled,
    // Next.js renders on the server, where there is no DOM.
    immediatelyRender: false,
    // The toolbar reads the editor during render.
    shouldRerenderOnTransaction: true,
    editorProps: {
      handleKeyDown: (view, event) => {
        if (!isNotes || event.key !== 'Tab') return false;

        const tabbable = Array.from(
          document.querySelectorAll<HTMLElement>(
            'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable="true"], [tabindex]:not([tabindex="-1"])'
          )
        ).filter(
          (element) =>
            element.getClientRects().length > 0 &&
            !element.closest('[inert], [aria-hidden="true"]')
        );
        const index = tabbable.indexOf(view.dom);
        const direction = event.shiftKey ? -1 : 1;
        const target =
          tabbable[index + direction] ??
          tabbable[direction < 0 ? tabbable.length - 1 : 0];
        event.preventDefault();
        event.stopPropagation();
        target?.focus();
        return true;
      },
      attributes: {
        ...Object.fromEntries(
          Object.entries(attributes)
            .filter(([, attribute]) => attribute !== undefined)
            .map(([name, attribute]) => [name, String(attribute)])
        ),
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-disabled': String(disabled),
        class: 'min-h-24 px-2.5 py-2 outline-none',
      },
    },
    onUpdate: ({ editor: current }) => onChange(toMarkdown(current)),
    onBlur: () => onBlur?.(),
  });

  // `null` while the link field is closed.
  const [linkUrl, setLinkUrl] = useState<string | null>(null);

  const state = editor && {
    link: editor.isActive('link'),
    items: (isNotes ? notesToolbar : toolbarGroups).map((group) =>
      group.map(({ command, active }) => ({
        pressed: active && editor.isActive(...active),
        // `can()` wrongly refuses toggles that first clear the block, such as a list from a heading.
        enabled: !!active || command(editor.can().chain().focus()).run(),
      }))
    ),
  };

  const submitLink = () => {
    if (editor && linkUrl !== null) {
      applyLink(editor, linkUrl.trim());
      setLinkUrl(null);
    }
  };

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  // Takes in outside changes, such as a form reset. Typing already matches `value`.
  useEffect(() => {
    if (editor && value !== toMarkdown(editor)) {
      editor.commands.setContent(value, {
        contentType: 'markdown',
        emitUpdate: false,
      });
    }
  }, [editor, value]);

  return (
    <div
      data-slot="rich-text-editor"
      className={cn(
        'w-full min-w-0 rounded-none border border-input bg-transparent text-xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring has-aria-disabled:bg-input/50 has-aria-disabled:opacity-50 has-aria-invalid:border-destructive has-aria-invalid:ring-1 has-aria-invalid:ring-destructive/20 dark:bg-input/30',
        // The placeholder must not match the disabled and invalid selectors above.
        '[&_.is-editor-empty]:before:pointer-events-none [&_.is-editor-empty]:before:float-left [&_.is-editor-empty]:before:h-0 [&_.is-editor-empty]:before:text-muted-foreground [&_.is-editor-empty]:before:content-[attr(data-placeholder)]',
        CONTENT_STYLES,
        className
      )}
    >
      <div
        role="group"
        aria-label={messages.richTextFormatting}
        className="flex flex-wrap gap-0.5 border-b border-input p-1"
      >
        {(isNotes ? notesToolbar : toolbarGroups).map((group, groupIndex) => (
          <Fragment key={group[0]?.label}>
            {group.map(({ label, Icon, command, active }, index) => {
              const item = state?.items[groupIndex]?.[index];
              return (
                <Button
                  key={label}
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="aria-pressed:bg-muted"
                  aria-label={messages[label]}
                  title={messages[label]}
                  aria-pressed={active ? (item?.pressed ?? false) : undefined}
                  disabled={disabled || !item?.enabled}
                  onClick={() =>
                    editor && command(editor.chain().focus()).run()
                  }
                >
                  <Icon />
                </Button>
              );
            })}
            <Separator orientation="vertical" className="mx-0.5" />
          </Fragment>
        ))}
        {!isNotes && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="aria-pressed:bg-muted"
            aria-label={messages.richTextLink}
            title={messages.richTextLink}
            aria-pressed={state?.link ?? false}
            aria-expanded={linkUrl !== null}
            disabled={disabled || !editor}
            onClick={() =>
              setLinkUrl((open) =>
                open === null
                  ? (editor?.getAttributes('link').href ?? '')
                  : null
              )
            }
          >
            <IconLink />
          </Button>
        )}
      </div>
      {linkUrl !== null && !disabled && (
        <div className="flex gap-1 border-b border-input p-1">
          <Input
            autoFocus
            aria-label={messages.richTextLinkUrl}
            placeholder="https://example.com"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              // Keeps Enter from submitting the outer form, Escape from closing a dialog.
              if (event.key === 'Enter' || event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
              }
              if (event.key === 'Enter') submitLink();
              if (event.key === 'Escape') {
                setLinkUrl(null);
                editor?.commands.focus();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={submitLink}>
            {messages.richTextApply}
          </Button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

type RichTextViewProps = {
  /** Markdown. */
  value: string;
  className?: string;
  variant?: 'full' | 'notes';
};

/** Markdown from RichTextEditor, shown read-only: no toolbar, no border. */
function RichTextView({
  value,
  className,
  variant = 'full',
}: RichTextViewProps) {
  const isNotes = variant === 'notes';
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        underline: false,
        link: isNotes ? false : { openOnClick: true },
        heading: isNotes ? false : {},
        code: isNotes ? false : {},
        codeBlock: isNotes ? false : {},
        blockquote: isNotes ? false : {},
        horizontalRule: isNotes ? false : {},
        strike: isNotes ? false : {},
      }),
      Markdown,
    ],
    content: value,
    contentType: 'markdown',
    editable: false,
    immediatelyRender: false,
  });

  useEffect(() => {
    editor?.commands.setContent(value, {
      contentType: 'markdown',
      emitUpdate: false,
    });
  }, [editor, value]);

  return (
    <div
      data-slot="rich-text-view"
      className={cn(
        'text-xs [&_.ProseMirror]:outline-none',
        CONTENT_STYLES,
        className
      )}
    >
      <EditorContent editor={editor} />
    </div>
  );
}

export { RichTextEditor, RichTextView };
