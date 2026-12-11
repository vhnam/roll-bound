import { describe, expect, it } from 'vitest';

import { mountExcerpt } from './mount-excerpt';

describe('mountExcerpt', () => {
  it('is empty without a description', () => {
    expect(mountExcerpt(null)).toBe('');
    expect(mountExcerpt('\n  \n')).toBe('');
  });

  it('takes the first line as plain text', () => {
    expect(
      mountExcerpt('\n## **Leica** [screw](https://x.test) mount\nmore')
    ).toBe('Leica screw mount');
    expect(mountExcerpt('- Canon `FD` and FL')).toBe('Canon FD and FL');
  });

  it('cuts a long line at 80 characters with an ellipsis', () => {
    const excerpt = mountExcerpt('word '.repeat(40));
    expect(excerpt.endsWith('…')).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(81);
  });
});
