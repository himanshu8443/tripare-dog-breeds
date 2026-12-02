import { deriveSizeBand } from '../domain/sizeBand';

describe('deriveSizeBand', () => {
  it('derives size band from max of male/female weight max (kg)', () => {
    expect(
      deriveSizeBand({
        maleWeight: { min: 3, max: 6 },
        femaleWeight: { min: 2, max: 5 },
      })
    ).toBe('small');

    expect(
      deriveSizeBand({
        maleWeight: { min: 15, max: 24 },
        femaleWeight: { min: 12, max: 20 },
      })
    ).toBe('medium');

    expect(
      deriveSizeBand({
        maleWeight: { min: 25, max: 35 },
        femaleWeight: { min: 22, max: 30 },
      })
    ).toBe('large');

    expect(
      deriveSizeBand({
        maleWeight: { min: 45, max: 60 },
        femaleWeight: { min: 40, max: 50 },
      })
    ).toBe('giant');
  });

  it('falls back to height when weight is missing', () => {
    expect(
      deriveSizeBand({
        maleHeight: { min: 20, max: 28 },
      })
    ).toBe('small');

    expect(
      deriveSizeBand({
        femaleHeight: { min: 35, max: 48 },
      })
    ).toBe('medium');

    expect(
      deriveSizeBand({
        maleHeight: { min: 55, max: 65 },
      })
    ).toBe('large');

    expect(
      deriveSizeBand({
        maleHeight: { min: 70, max: 82 },
      })
    ).toBe('giant');
  });

  it('returns unknown when both weight and height are missing', () => {
    expect(deriveSizeBand({})).toBe('unknown');
    expect(
      deriveSizeBand({
        maleWeight: { min: null, max: null },
        femaleHeight: { min: null, max: null },
      })
    ).toBe('unknown');
  });
});
