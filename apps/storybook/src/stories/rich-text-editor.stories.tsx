import { useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import { Button } from '@roll-bound/ui/components/button';
import {
  RichTextEditor,
  RichTextView,
} from '@roll-bound/ui/composed/rich-text-editor';

import preview from '../../.storybook/preview';

const sample = `## Push to 1600

Metered for **EI 1600**, develop *+2 stops*.

- Agitate gently
- [Data sheet](https://example.com)

> Lab: ask for uncut negatives.`;

function Demo({
  initialValue = '',
  onChange,
  ...props
}: Partial<React.ComponentProps<typeof RichTextEditor>> & {
  initialValue?: string;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <div className="w-96 space-y-2">
      <RichTextEditor
        aria-label="Notes"
        placeholder="Add notes…"
        {...props}
        value={value}
        onChange={(markdown) => {
          setValue(markdown);
          onChange?.(markdown);
        }}
      />
      <Button type="button" variant="outline" onClick={() => setValue('')}>
        Reset
      </Button>
    </div>
  );
}

const meta = preview.meta({
  title: 'Composed/RichTextEditor',
  component: RichTextEditor,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { value: '', onChange: fn() },
  render: ({ onChange }) => <Demo onChange={onChange} />,
});

export const Default = meta.story({
  play: async ({ args, canvas }) => {
    const textbox = await canvas.findByRole('textbox', { name: 'Notes' });
    const bold = canvas.getByRole('button', { name: 'Bold' });

    await userEvent.click(textbox);
    await userEvent.click(bold);
    await userEvent.keyboard('Portra');
    await expect(args.onChange).toHaveBeenLastCalledWith('**Portra**');
    await expect(bold).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(textbox.textContent).toBe(''));

    // Emptied by typing, not by reset: the value must be '', not markup.
    await userEvent.click(textbox);
    await userEvent.keyboard('a{Enter}b{Backspace}{Backspace}{Backspace}');
    await expect(args.onChange).toHaveBeenLastCalledWith('');
  },
});

export const Toolbar = meta.story({
  play: async ({ args, canvas }) => {
    const textbox = await canvas.findByRole('textbox', { name: 'Notes' });
    const button = (name: string) => canvas.getByRole('button', { name });

    await userEvent.click(textbox);
    await userEvent.click(button('Heading 3'));
    await userEvent.keyboard('Roll');
    await expect(args.onChange).toHaveBeenLastCalledWith('### Roll');

    await userEvent.click(button('Undo'));
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(''));
    await userEvent.click(button('Redo'));
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith('### Roll')
    );

    await userEvent.click(button('Reset'));
    await userEvent.click(textbox);
    await userEvent.click(button('Link'));
    await userEvent.keyboard('example.com{Enter}');
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(
        '[example.com](https://example.com)'
      )
    );

    await userEvent.click(button('Reset'));
    await userEvent.click(textbox);
    await userEvent.click(button('Link'));
    await userEvent.keyboard('javascript:alert(1){Enter}');
    await expect(textbox.querySelector('[href^="javascript:"]')).toBeNull();
    await expect(args.onChange).not.toHaveBeenCalledWith(
      expect.stringContaining('](javascript:')
    );
  },
});

export const WithContent = meta.story({
  render: ({ onChange }) => <Demo initialValue={sample} onChange={onChange} />,
  play: async ({ args, canvas }) => {
    const textbox = await canvas.findByRole('textbox', { name: 'Notes' });
    await expect(textbox.querySelector('h2')).toHaveTextContent('Push to 1600');
    await expect(textbox.querySelectorAll('li')).toHaveLength(2);
    // Loading must not rewrite the stored value.
    await expect(args.onChange).not.toHaveBeenCalled();
    // The toolbar is ready before the first click into the editor.
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Bold' })).toBeEnabled()
    );
    await expect(canvas.getByRole('button', { name: 'Undo' })).toBeDisabled();

    // The cursor starts in the heading, where a list must still work.
    await userEvent.click(canvas.getByRole('button', { name: 'Bullet list' }));
    await expect(textbox.querySelector('h2')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(sample);
  },
});

// Stored Markdown is user input: it must not become script in the editor.
export const UnsafeContent = meta.story({
  render: () => (
    <Demo
      initialValue={
        '[link](javascript:alert(1))\n\n<img src="x" onerror="alert(1)"><script>alert(1)</script>'
      }
    />
  ),
  play: async ({ canvas }) => {
    const textbox = await canvas.findByRole('textbox', { name: 'Notes' });
    await expect(
      textbox.querySelector('script, [onerror], [href^="javascript:"]')
    ).toBeNull();
  },
});

export const Disabled = meta.story({
  render: () => <Demo initialValue={sample} disabled />,
  play: async ({ canvas }) => {
    const textbox = await canvas.findByRole('textbox', { name: 'Notes' });
    await expect(textbox).toHaveAttribute('contenteditable', 'false');
  },
});

export const Invalid = meta.story({ render: () => <Demo aria-invalid /> });

/** The read-only view of saved notes. */
export const View = meta.story({
  render: () => (
    <div className="w-96">
      <RichTextView value={sample} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('heading', { name: 'Push to 1600' })
    ).toBeVisible();
    await expect(
      canvas.queryByRole('group', { name: 'Formatting' })
    ).toBeNull();
    await expect(canvas.getByText('EI 1600').tagName).toBe('STRONG');
  },
});
