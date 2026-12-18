import { describe, expect, it } from 'vitest';

import { labFieldsSchema, labSchema, type Lab } from '@roll-bound/contracts';

import { labChoiceOptions, labServicesNote } from './lab-choice';
import type { ListedLab } from './lab-inventory';

let next = 0;
const lab = ({
  favorite = false,
  ...fields
}: Partial<ListedLab>): ListedLab => ({
  ...labSchema.parse({
    ...labFieldsSchema.parse({ name: 'Lab' }),
    id: `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    scanners: [],
    scope: 'public',
    status: 'active',
    version: 1,
    ...fields,
  }),
  favorite,
});

describe('lab choice', () => {
  const zeta = lab({ name: 'Zeta Lab' });
  const alpha = lab({ name: 'alpha lab' });
  const ownBeta = lab({ name: 'Beta Lab', scope: 'personal' });
  const ownAardvark = lab({ name: 'Aardvark Lab', scope: 'personal' });
  const favoriteYork = lab({ name: 'York Lab', favorite: true });
  const favoriteOwn = lab({
    name: 'Home Darkroom',
    scope: 'personal',
    favorite: true,
  });
  const closed = lab({ name: 'Old Lab', operatingStatus: 'permanentlyClosed' });
  const archivedOwn = lab({
    name: 'Gone Lab',
    scope: 'personal',
    status: 'archived',
  });
  const all = [zeta, alpha, ownBeta, ownAardvark, favoriteYork, favoriteOwn];
  const text = {
    mine: 'Mine',
    permanentlyClosed: 'Permanently closed',
    archived: 'Archived',
    locale: 'en',
  };
  const labels = (labs: ListedLab[], currentLabId?: string | null) =>
    labChoiceOptions(labs, currentLabId, text).map((option) => option.label);

  it('lists favorites first, then public labs by name, then personal ones marked Mine', () => {
    expect(labels(all)).toEqual([
      'Home Darkroom (Mine)',
      'York Lab',
      'alpha lab',
      'Zeta Lab',
      'Aardvark Lab (Mine)',
      'Beta Lab (Mine)',
    ]);
  });

  it('lists a permanently closed lab with its label, for past records', () => {
    expect(labels([closed])).toEqual(['Old Lab (Permanently closed)']);
  });

  it('leaves out an archived lab unless the record already has it', () => {
    expect(labels([zeta, archivedOwn])).toEqual(['Zeta Lab']);
    expect(labels([zeta, archivedOwn], archivedOwn.id)).toEqual([
      'Zeta Lab',
      'Gone Lab (Mine, Archived)',
    ]);
  });

  it('searches the city and country after the name', () => {
    const [option] = labChoiceOptions(
      [lab({ name: 'Riverside', city: 'Valencia', country: 'ES' })],
      null,
      text
    );
    expect(option).toMatchObject({
      value: expect.any(String),
      detail: 'Valencia, Spain',
    });
  });
});

describe('lab services note', () => {
  const lab = (fields: Partial<Lab>) =>
    labFieldsSchema.parse({ name: 'Lab', ...fields });

  it('gives what the lab has confirmed, as a reference', () => {
    expect(
      labServicesNote(
        lab({ developmentProcesses: ['C-41', 'E-6'], pushPull: 'yes' }),
        'C-41'
      )
    ).toEqual({
      processes: ['C-41', 'E-6'],
      pushPull: 'yes',
      isUnconfirmed: false,
    });
    expect(labServicesNote(lab({ pushPull: 'no' }), null)).toMatchObject({
      processes: null,
      pushPull: 'no',
    });
  });

  it('flags, without blocking, a chosen process the lab has not confirmed', () => {
    expect(
      labServicesNote(lab({ developmentProcesses: ['C-41'] }), 'blackAndWhite')
        .isUnconfirmed
    ).toBe(true);
  });

  it('flags any process when the lab has no development recorded', () => {
    expect(labServicesNote(lab({}), 'E-6').isUnconfirmed).toBe(true);
    expect(labServicesNote(lab({}), null).isUnconfirmed).toBe(false);
  });
});
