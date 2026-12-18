import { describe, expect, it } from 'vitest';

import { markdownExcerpt, markdownPlainText } from './markdown-excerpt';

describe('markdownExcerpt', () => {
  it('is empty without a description', () => {
    expect(markdownExcerpt(null)).toBe('');
    expect(markdownExcerpt('\n  \n')).toBe('');
  });

  it('takes the first line as plain text', () => {
    expect(
      markdownExcerpt('\n## **Leica** [screw](https://x.test) mount\nmore')
    ).toBe('Leica screw mount');
    expect(markdownExcerpt('- Canon `FD` and FL')).toBe('Canon FD and FL');
  });

  it('cuts a long line at 80 characters with an ellipsis', () => {
    const excerpt = markdownExcerpt('word '.repeat(40));
    expect(excerpt.endsWith('…')).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(81);
  });
});

describe('markdownPlainText', () => {
  it('keeps every line, as plain text', () => {
    expect(
      markdownPlainText('## **Leica** mount\n- bayonet [M](https://x.test)')
    ).toBe('Leica mount bayonet M');
    expect(markdownPlainText(null)).toBe('');
  });
});
