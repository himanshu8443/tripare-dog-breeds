function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  apiBaseUrl: (
    process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || 'https://dogapi.dog/api/v2'
  ).replace(/\/+$/, ''),
  pageSize: parsePositiveInt(process.env.EXPO_PUBLIC_PAGE_SIZE, 48),
  imageCacheMaxMb: parsePositiveInt(process.env.EXPO_PUBLIC_IMAGE_CACHE_MAX_MB, 50),
  staleTimeMs: parsePositiveInt(process.env.EXPO_PUBLIC_STALE_TIME_MS, 3_600_000),
} as const;
