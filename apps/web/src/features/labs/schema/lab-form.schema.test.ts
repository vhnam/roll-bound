import { describe, expect, it } from 'vitest';

import {
  EMPTY_LAB_FORM,
  labFieldErrors,
  type LabFormValues,
  labFormSchema,
  toLabFields,
  toLabFormValues,
} from './lab-form.schema';

describe('lab form', () => {
  it('sends one social link per line and blank fields as not recorded', () => {
    const fields = toLabFields({
      ...EMPTY_LAB_FORM,
      name: 'Riverside Film Lab',
      socialLinks: '\n https://a.example \n\nhttps://b.example\n',
    });
    expect(fields).toMatchObject({
      name: 'Riverside Film Lab',
      city: null,
      country: null,
      socialLinks: ['https://a.example', 'https://b.example'],
      filmFormats: null,
      developmentProcesses: null,
      pushPull: 'unknown',
    });
  });

  it('round-trips a saved lab', () => {
    const values: LabFormValues = {
      ...EMPTY_LAB_FORM,
      name: 'Riverside Film Lab',
      country: 'ES',
      socialLinks: 'https://a.example\nhttps://b.example',
      developmentProcesses: ['E-6'],
      scanning: 'yes',
    };
    const lab = {
      ...toLabFields(values),
      id: '00000000-0000-4000-8000-000000000001',
      scope: 'personal' as const,
      status: 'active' as const,
      version: 1,
      scanners: [],
    };
    expect(toLabFormValues(lab)).toEqual(values);
  });

  it('refuses more than five social links or one that is not https', () => {
    const issues = (socialLinks: string) =>
      labFormSchema
        .safeParse({ ...EMPTY_LAB_FORM, name: 'Lab', socialLinks })
        .error?.issues.map((issue) => issue.path.join('.'));
    expect(issues('http://a.example')).toEqual(['socialLinks']);
    expect(
      issues(
        Array.from(
          { length: 6 },
          (_, index) => `https://${index}.example`
        ).join('\n')
      )
    ).toEqual(['socialLinks']);
  });

  it('shows an api refusal of one social link on the social links field', () => {
    expect(
      labFieldErrors({ 'socialLinks.2': 'Enter an https address.', bogus: 'x' })
    ).toEqual([{ field: 'socialLinks', reason: 'Enter an https address.' }]);
  });
});
