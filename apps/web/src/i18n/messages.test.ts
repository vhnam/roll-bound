import { describe, expect, it } from 'vitest';

import { DEFAULT_UI_MESSAGES } from '@roll-bound/ui/providers/ui-messages';

import en from '#/i18n/messages/en.json';
import vi from '#/i18n/messages/vi.json';

// Every dotted key path of a messages file, so a missing translation shows by name.
function keyPaths(tree: object, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keyPaths(value, `${prefix}${key}.`)
      : [`${prefix}${key}`]
  );
}

describe('messages', () => {
  it('Vietnamese has exactly the keys English has', () => {
    expect(keyPaths(vi).sort()).toEqual(keyPaths(en).sort());
  });

  it('no Vietnamese message is empty', () => {
    expect(
      keyPaths(vi).filter((path) => {
        const value = path
          .split('.')
          .reduce<unknown>(
            (node, key) => (node as Record<string, unknown>)[key],
            vi
          );
        return value === '';
      })
    ).toEqual([]);
  });

  it("the English `ui` messages are the shared components' defaults", () => {
    expect(en.ui).toEqual(DEFAULT_UI_MESSAGES);
  });
});
