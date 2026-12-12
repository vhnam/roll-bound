import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { createMountSchema, updateMountSchema } from './mounts.schema';

describe('createMountSchema', () => {
  it('trims the name and takes a null description', () => {
    expect(
      createMountSchema.parse({
        id: randomUUID(),
        name: '  Leica M ',
        description: null,
      })
    ).toMatchObject({ name: 'Leica M', description: null });
  });

  it('turns a blank description into null', () => {
    const result = createMountSchema.parse({
      id: randomUUID(),
      name: 'Leica M',
      description: '  \n ',
    });
    expect(result.description).toBeNull();
  });

  it('needs a name, up to 200 characters', () => {
    const id = randomUUID();
    expect(
      createMountSchema.safeParse({ id, name: '  ', description: null }).success
    ).toBe(false);
    expect(
      createMountSchema.safeParse({
        id,
        name: 'x'.repeat(201),
        description: null,
      }).success
    ).toBe(false);
  });

  it('limits the description to 2,000 characters', () => {
    const body = { id: randomUUID(), name: 'Leica M' };
    expect(
      createMountSchema.safeParse({ ...body, description: 'x'.repeat(2000) })
        .success
    ).toBe(true);
    expect(
      createMountSchema.safeParse({ ...body, description: 'x'.repeat(2001) })
        .success
    ).toBe(false);
  });

  it('refuses fields a mount no longer has', () => {
    expect(
      createMountSchema.safeParse({
        id: randomUUID(),
        name: 'Leica M',
        description: null,
        aliases: ['M'],
      }).success
    ).toBe(false);
  });
});

describe('updateMountSchema', () => {
  it('needs the version it edits', () => {
    expect(
      updateMountSchema.safeParse({ name: 'Leica M', description: null })
        .success
    ).toBe(false);
  });
});
