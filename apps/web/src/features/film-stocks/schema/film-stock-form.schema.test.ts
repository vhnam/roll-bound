import { describe, expect, it } from 'vitest';

import en from '#/i18n/messages/en.json';

import {
  EMPTY_FILM_STOCK_FORM,
  filmStockFormSchema,
} from './film-stock-form.schema';

const hasMessage = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      en
    ) !== undefined;

describe('filmStockFormSchema', () => {
  it('reports each problem as a translatable message key', () => {
    const result = filmStockFormSchema.safeParse({
      ...EMPTY_FILM_STOCK_FORM,
      boxIso: '1000-100',
      productWebsite: 'http://example.com',
      processRecommendations: [
        { process: '', recommendedShootingIso: '0' },
        { process: 'C-41', recommendedShootingIso: '' },
        { process: 'C-41', recommendedShootingIso: 'x' },
      ],
    });
    const messages = result.error?.issues.map((issue) => issue.message) ?? [];

    expect(messages).toEqual(
      expect.arrayContaining([
        'filmStocks.brandRequired',
        'filmStocks.nameRequired',
        'filmStocks.isoOrder',
        'filmStocks.httpsAddress',
        'filmStocks.chooseProcessError',
        'filmStocks.isoBetween',
        'filmStocks.processOnce',
        'filmStocks.wholeIso',
      ])
    );
    expect(messages.every(hasMessage)).toBe(true);
  });
});
