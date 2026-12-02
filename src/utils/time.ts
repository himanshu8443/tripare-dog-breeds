const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export function formatRelativeTime(
  timestampMs: number | null,
  nowMs: number = Date.now()
): string {
  if (timestampMs === null || !Number.isFinite(timestampMs)) {
    return 'never';
  }

  const diffMs = Math.max(0, nowMs - timestampMs);

  if (diffMs < MINUTE_MS) {
    return 'just now';
  }

  if (diffMs < HOUR_MS) {
    const minutes = Math.floor(diffMs / MINUTE_MS);
    return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
  }

  if (diffMs < DAY_MS) {
    const hours = Math.floor(diffMs / HOUR_MS);
    return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  }

  const days = Math.floor(diffMs / DAY_MS);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}
