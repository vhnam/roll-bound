// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { createLabels } from '#/shared/hooks/use-labels';

import vi from '#/i18n/messages/vi.json';

import { describeFilmStockValue } from './film-stock-describe';

const labels = createLabels(
  createTranslator({ locale: 'vi', messages: vi, namespace: 'labels' })
);
const translate = createTranslator({
  locale: 'vi',
  messages: vi,
  namespace: 'filmStocks',
});
const describeValue = (field: string, value: unknown) =>
  describeFilmStockValue({
    field,
    value,
    labels,
    translate,
    originals: [{ id: 'stock-1', brand: 'Kodak', name: 'Vision3 250D' }],
  });

describe('describeFilmStockValue', () => {
  it('names a code in the person’s language', () => {
    expect(describeValue('filmType', 'colorNegative')).toBe(
      vi.labels.filmType.colorNegative
    );
    expect(describeValue('formatFamily', 'motionPicture')).toBe(
      vi.filmStocks.familyMotion
    );
  });

  it('lists formats and process recommendations without JSON', () => {
    expect(describeValue('formats', ['135', '120'])).toBe(
      `${vi.labels.stillFormat['135']}, ${vi.labels.stillFormat['120']}`
    );
    expect(
      describeValue('processRecommendations', [
        { process: 'C-41', recommendedShootingIso: '400' },
        { process: 'E-6', recommendedShootingIso: '' },
      ])
    ).toBe(
      `${vi.labels.process['C-41']} · ISO 400, ${vi.labels.process['E-6']}`
    );
  });

  it('names the original stock and keeps typed text unchanged', () => {
    expect(describeValue('originalStockId', 'stock-1')).toBe(
      'Kodak Vision3 250D'
    );
    expect(describeValue('name', 'Gold 200')).toBe('Gold 200');
  });

  it('says that an empty value is not set', () => {
    expect(describeValue('filmType', '')).toBe(vi.filmStocks.notSet);
    expect(describeValue('formats', [])).toBe(vi.filmStocks.notSet);
  });
});
