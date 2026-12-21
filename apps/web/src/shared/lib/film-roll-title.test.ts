// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import type { FilmRoll } from '@roll-bound/contracts';

import { createLabels } from '#/shared/hooks/use-labels';

import vi from '#/i18n/messages/vi.json';

import { filmRollTitle } from './film-roll-title';

const labels = createLabels(
  createTranslator({ locale: 'vi', messages: vi, namespace: 'labels' })
);
const title = (format: string) =>
  filmRollTitle(
    { stock: { brand: 'Kodak', name: 'Gold' }, format } as FilmRoll,
    labels
  );

describe('filmRollTitle', () => {
  it('keeps 135 and 120 as they are', () => {
    expect(title('135')).toBe('Kodak Gold · 135');
    expect(title('120')).toBe('Kodak Gold · 120');
  });

  it('names sheet film and motion picture formats, not their codes', () => {
    expect(title('sheet')).toBe(`Kodak Gold · ${vi.labels.stillFormat.sheet}`);
    expect(title('Super 8')).toBe(
      `Kodak Gold · ${vi.labels.motionFormat.Super8}`
    );
    expect(title('16mm')).toBe(
      `Kodak Gold · ${vi.labels.motionFormat['16mm']}`
    );
  });
});
