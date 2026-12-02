import { formatRelativeTime } from '../utils/time';

describe('formatRelativeTime', () => {
  const base = 1_700_000_000_000;

  it('returns never when timestamp is null', () => {
    expect(formatRelativeTime(null, base)).toBe('never');
  });

  it('returns just now for < 60 seconds', () => {
    expect(formatRelativeTime(base - 15_000, base)).toBe('just now');
    expect(formatRelativeTime(base + 5_000, base)).toBe('just now');
  });

  it('formats minutes accurately', () => {
    expect(formatRelativeTime(base - 60_000, base)).toBe('1 minute ago');
    expect(formatRelativeTime(base - 12 * 60_000, base)).toBe('12 minutes ago');
  });

  it('formats hours accurately', () => {
    expect(formatRelativeTime(base - 60 * 60_000, base)).toBe('1 hour ago');
    expect(formatRelativeTime(base - 2 * 60 * 60_000, base)).toBe('2 hours ago');
  });

  it('formats days accurately', () => {
    expect(formatRelativeTime(base - 24 * 60 * 60_000, base)).toBe('1 day ago');
    expect(formatRelativeTime(base - 3 * 24 * 60 * 60_000, base)).toBe('3 days ago');
  });
});
