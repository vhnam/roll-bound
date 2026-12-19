import { describe, expect, it } from 'vitest';

import { daysSince } from '#/features/home/lib/days-since';

describe('daysSince', () => {
  it('counts calendar days, with zero for today', () => {
    expect(daysSince('2026-12-19', '2026-12-19')).toBe(0);
    expect(daysSince('2026-02-28', '2026-03-01')).toBe(1);
    expect(daysSince('2025-12-31', '2026-12-31')).toBe(365);
  });

  it('has no elapsed time for a missing or future date', () => {
    expect(daysSince(null, '2026-12-19')).toBeNull();
    expect(daysSince('2026-12-20', '2026-12-19')).toBeNull();
  });
});
