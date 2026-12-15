import { describe, expect, it } from 'vitest';

import { decideAdd } from './use-gear-add';

const attempt = (raw: string, saved = raw) => ({
  raw: { brand: raw },
  saved: { brand: saved },
});

describe('decideAdd', () => {
  it('adds when the found values match an attempt and the form is unchanged', () => {
    expect(
      decideAdd({ brand: 'Nikon' }, [attempt('Nikon')], { brand: 'Nikon' })
    ).toEqual({ outcome: 'added' });
  });

  it('matches any of the unconfirmed attempts, not only the last', () => {
    const result = decideAdd(
      { brand: 'Nikon' },
      [attempt('Nikon'), attempt('Canon')],
      { brand: 'Canon' }
    );
    expect(result).toEqual({
      outcome: 'handOver',
      sent: { brand: 'Nikon' },
      isChangedElsewhere: false,
    });
  });

  it('hands over with the later typing when the form changed since', () => {
    expect(
      decideAdd({ brand: 'Nikon' }, [attempt('Nikon')], { brand: 'Nikon F' })
    ).toEqual({
      outcome: 'handOver',
      sent: { brand: 'Nikon' },
      isChangedElsewhere: false,
    });
  });

  it('hands over as changed elsewhere when no attempt matches', () => {
    expect(
      decideAdd({ brand: 'Leica' }, [attempt('Nikon'), attempt('Canon')], {
        brand: 'Canon',
      })
    ).toEqual({
      outcome: 'handOver',
      sent: { brand: 'Canon' },
      isChangedElsewhere: true,
    });
  });

  it('compares what the api gives back, not what was typed', () => {
    expect(
      decideAdd({ brand: 'Nikon' }, [attempt(' Nikon ', 'Nikon')], {
        brand: ' Nikon ',
      })
    ).toEqual({ outcome: 'added' });
  });
});
