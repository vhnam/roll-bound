import { describe, expect, it } from 'vitest';

import {
  createLabSchema,
  labFieldsSchema,
  labSchema,
  saveLabPreferenceSchema,
  updateLabSchema,
} from './labs.schema';

const issuePaths = (input: unknown) =>
  labFieldsSchema
    .safeParse(input)
    .error?.issues.map((issue) => issue.path.join('.'));

describe('labFieldsSchema', () => {
  it('needs only a name and starts every service at unknown', () => {
    expect(labFieldsSchema.parse({ name: ' Riverside Film Lab ' })).toEqual({
      name: 'Riverside Film Lab',
      description: null,
      address: null,
      city: null,
      country: null,
      website: null,
      email: null,
      phone: null,
      socialLinks: [],
      operatingStatus: 'unknown',
      filmFormats: null,
      developmentProcesses: null,
      pushPull: 'unknown',
      scanning: 'unknown',
      additionalServices: null,
      serviceNotes: null,
      scannerIds: [],
      defaultScannerId: null,
    });
    expect(issuePaths({ name: '  ' })).toContain('name');
  });

  it('enforces the text limits', () => {
    const tooLong = {
      name: 'x'.repeat(201),
      description: 'x'.repeat(2001),
      address: 'x'.repeat(501),
      city: 'x'.repeat(201),
      phone: 'x'.repeat(51),
      additionalServices: 'x'.repeat(501),
      serviceNotes: 'x'.repeat(1001),
    };
    expect(issuePaths(tooLong)).toEqual(
      expect.arrayContaining(Object.keys(tooLong))
    );
    expect(
      labFieldsSchema.safeParse({
        name: 'Lab',
        address: 'x'.repeat(500),
        phone: '+34 600 000 000'.padEnd(50, '0'),
        serviceNotes: 'x'.repeat(1000),
      }).success
    ).toBe(true);
  });

  it('accepts an ISO 3166-1 country code only', () => {
    expect(labFieldsSchema.parse({ name: 'Lab', country: 'VN' }).country).toBe(
      'VN'
    );
    expect(issuePaths({ name: 'Lab', country: 'XX' })).toContain('country');
    expect(issuePaths({ name: 'Lab', country: 'Spain' })).toContain('country');
  });

  it('accepts only https addresses up to 500 characters', () => {
    const https = 'https://lab.example.com';
    const parsed = labFieldsSchema.parse({
      name: 'Lab',
      website: https,
      socialLinks: [`${https}/instagram`],
    });
    expect(parsed.website).toBe(https);
    expect(parsed.socialLinks).toEqual([`${https}/instagram`]);

    for (const bad of [
      'http://lab.example.com',
      'lab.example.com',
      `${https}/${'x'.repeat(500)}`,
    ]) {
      expect(issuePaths({ name: 'Lab', website: bad })).toContain('website');
      expect(issuePaths({ name: 'Lab', socialLinks: [bad] })).toContain(
        'socialLinks.0'
      );
    }
  });

  it('keeps at most 5 social links', () => {
    const links = (count: number) =>
      Array.from({ length: count }, (_, index) => `https://s${index}.example`);
    expect(
      labFieldsSchema.safeParse({ name: 'Lab', socialLinks: links(5) }).success
    ).toBe(true);
    expect(issuePaths({ name: 'Lab', socialLinks: links(6) })).toContain(
      'socialLinks'
    );
  });

  it('validates the email and turns a blank one into null', () => {
    expect(
      labFieldsSchema.parse({ name: 'Lab', email: ' hello@lab.example ' }).email
    ).toBe('hello@lab.example');
    expect(labFieldsSchema.parse({ name: 'Lab', email: '  ' }).email).toBe(
      null
    );
    expect(issuePaths({ name: 'Lab', email: 'not an email' })).toContain(
      'email'
    );
  });

  it('records services as not recorded or a confirmed list', () => {
    const confirmed = labFieldsSchema.parse({
      name: 'Lab',
      filmFormats: ['135', 'sheet'],
      developmentProcesses: ['C-41', 'E-6'],
      pushPull: 'yes',
      scanning: 'no',
      operatingStatus: 'permanentlyClosed',
    });
    expect(confirmed).toMatchObject({
      filmFormats: ['135', 'sheet'],
      developmentProcesses: ['C-41', 'E-6'],
      pushPull: 'yes',
      scanning: 'no',
      operatingStatus: 'permanentlyClosed',
    });
    // A missing value means "not confirmed", so an empty list says nothing.
    expect(
      labFieldsSchema.parse({ name: 'Lab', filmFormats: [] }).filmFormats
    ).toBe(null);

    expect(issuePaths({ name: 'Lab', filmFormats: ['35mm'] })).toContain(
      'filmFormats.0'
    );
    expect(
      issuePaths({ name: 'Lab', developmentProcesses: ['C-22'] })
    ).toContain('developmentProcesses.0');
    expect(issuePaths({ name: 'Lab', pushPull: 'maybe' })).toContain(
      'pushPull'
    );
    expect(issuePaths({ name: 'Lab', operatingStatus: 'closed' })).toContain(
      'operatingStatus'
    );
  });
});

describe('lab write and response schemas', () => {
  const id = 'bb99be5c-e4f3-48bb-81a2-491e4501c530';

  it('keeps scope, owner and status out of the writable values', () => {
    for (const extra of [
      { scope: 'public' },
      { ownerId: 'user-1' },
      { status: 'archived' },
    ]) {
      expect(
        createLabSchema.safeParse({ id, name: 'Lab', ...extra }).success
      ).toBe(false);
    }
  });

  it('rejects a default scanner outside the listed models', () => {
    expect(
      createLabSchema.safeParse({
        id,
        name: 'Lab',
        scannerIds: [],
        defaultScannerId: id,
      }).success
    ).toBe(false);
    expect(
      createLabSchema.safeParse({
        id,
        name: 'Lab',
        scannerIds: [id],
        defaultScannerId: id,
      }).success
    ).toBe(true);
  });

  it('updates with a status and the expected version', () => {
    expect(
      updateLabSchema.parse({
        name: 'Lab',
        status: 'archived',
        expectedVersion: 2,
      })
    ).toMatchObject({ status: 'archived', expectedVersion: 2 });
    expect(updateLabSchema.safeParse({ name: 'Lab' }).success).toBe(false);
  });

  it('answers with the scope, status and version', () => {
    expect(
      labSchema.parse({
        ...labFieldsSchema.parse({ name: 'Lab' }),
        id,
        scanners: [],
        scope: 'personal',
        status: 'active',
        version: 1,
      })
    ).toMatchObject({ scope: 'personal', status: 'active', version: 1 });
  });
});

describe('saveLabPreferenceSchema', () => {
  it('saves only what is sent, and blank notes as none', () => {
    expect(saveLabPreferenceSchema.parse({ favorite: true })).toEqual({
      favorite: true,
    });
    expect(
      saveLabPreferenceSchema.parse({ notes: '  ', expectedVersion: 2 })
    ).toEqual({ notes: null, expectedVersion: 2 });
  });

  it('caps notes at the gear notes limit and refuses other fields', () => {
    const paths = (input: unknown) =>
      saveLabPreferenceSchema
        .safeParse(input)
        .error?.issues.map((issue) => issue.path.join('.'));
    expect(paths({ notes: 'x'.repeat(2000) })).toBeUndefined();
    expect(paths({ notes: 'x'.repeat(2001) })).toEqual(['notes']);
    expect(paths({ favorite: true, name: 'Lab' })).toEqual(['']);
    expect(paths({ favorite: true, expectedVersion: 0 })).toEqual([
      'expectedVersion',
    ]);
  });
});
