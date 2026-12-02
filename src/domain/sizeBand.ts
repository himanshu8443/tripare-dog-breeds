import type { NumericRange, SizeBand } from './types';

export interface SizeBandInput {
  maleWeight?: NumericRange | null;
  femaleWeight?: NumericRange | null;
  maleHeight?: NumericRange | null;
  femaleHeight?: NumericRange | null;
}

function maxValidNumber(a: number | null | undefined, b: number | null | undefined): number | null {
  const candidates = [a, b].filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
  );
  if (candidates.length === 0) return null;
  return Math.max(...candidates);
}

function pickRangeValue(range: NumericRange | null | undefined): number | null {
  if (!range) return null;
  if (typeof range.max === 'number' && Number.isFinite(range.max) && range.max > 0) {
    return range.max;
  }
  if (typeof range.min === 'number' && Number.isFinite(range.min) && range.min > 0) {
    return range.min;
  }
  return null;
}

/**
 * Derives size band from max of male/female weight max (kg):
 * <10 small, <25 medium, <45 large, else giant.
 * Falls back to height (cm) if weight is missing (<30 small, <50 medium, <70 large, else giant).
 */
export function deriveSizeBand(input: SizeBandInput): SizeBand {
  const weightMax = maxValidNumber(
    pickRangeValue(input.maleWeight),
    pickRangeValue(input.femaleWeight)
  );
  if (weightMax !== null) {
    if (weightMax < 10) return 'small';
    if (weightMax < 25) return 'medium';
    if (weightMax < 45) return 'large';
    return 'giant';
  }

  const heightMax = maxValidNumber(
    pickRangeValue(input.maleHeight),
    pickRangeValue(input.femaleHeight)
  );
  if (heightMax !== null) {
    if (heightMax < 30) return 'small';
    if (heightMax < 50) return 'medium';
    if (heightMax < 70) return 'large';
    return 'giant';
  }

  return 'unknown';
}
