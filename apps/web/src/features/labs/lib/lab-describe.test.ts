// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { createLabels } from '#/shared/hooks/use-labels';

import vi from '#/i18n/messages/vi.json';

import { describeLabValue } from './lab-describe';

const describeValue = (field: string, value: unknown) =>
  describeLabValue({
    field,
    value,
    locale: 'vi',
    labels: createLabels(
      createTranslator({ locale: 'vi', messages: vi, namespace: 'labels' })
    ),
    translate: createTranslator({
      locale: 'vi',
      messages: vi,
      namespace: 'labs',
    }),
    scanners: [
      { id: 'scanner-1', name: 'Noritsu HS-1800' },
      { id: 'scanner-2', name: 'Frontier SP-3000' },
    ],
  });

describe('describeLabValue', () => {
  it('names scanners, not their ids', () => {
    expect(describeValue('defaultScannerId', 'scanner-1')).toBe(
      'Noritsu HS-1800'
    );
    expect(describeValue('scannerIds', ['scanner-1', 'scanner-2'])).toBe(
      'Noritsu HS-1800, Frontier SP-3000'
    );
  });

  it('names codes and answers in the person’s language', () => {
    expect(describeValue('developmentProcesses', ['C-41'])).toBe(
      vi.labels.process['C-41']
    );
    expect(describeValue('filmFormats', ['135'])).toBe(
      vi.labels.stillFormat['135']
    );
    expect(describeValue('scanning', 'yes')).toBe(vi.labs.answerYes);
  });

  it('says that an empty value is not recorded', () => {
    expect(describeValue('defaultScannerId', '')).toBe(vi.labs.notRecorded);
    expect(describeValue('scannerIds', [])).toBe(vi.labs.notRecorded);
  });
});
