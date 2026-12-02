import { Image } from 'expo-image';
import { Platform } from 'react-native';
import { env } from '../config/env';
import {
  clearImageCacheEntries,
  getImageCacheEntries,
  recordImageCacheAccess,
  recordImageCacheAccessBatch,
} from '../db/repository';
import type { Breed, BreedImage } from '../domain/types';

/**
 * Image caching policy:
 * - List rows: prefetch and disk-cache only `thumb` URLs via expo-image.
 * - Gallery tab: load `medium` URLs on demand when opened.
 * - Full-screen view: load `large` URLs only on explicit full-screen tap.
 *
 * Disk size is bounded by `EXPO_PUBLIC_IMAGE_CACHE_MAX_MB` and tracked via
 * `image_cache(url, bytes, last_access)` in SQLite. When tracked bytes exceed
 * the cap, we fall back to `Image.clearDiskCache()` and reset the LRU table.
 */

const ESTIMATED_THUMB_BYTES = 25 * 1024;
const ESTIMATED_MEDIUM_BYTES = 120 * 1024;
const ESTIMATED_LARGE_BYTES = 350 * 1024;
const DEFAULT_PREFETCH_BATCH_SIZE = 16;

export function configureImageCache(maxMb: number = env.imageCacheMaxMb): void {
  if (Platform.OS === 'ios' && typeof Image.configureCache === 'function') {
    Image.configureCache({
      maxDiskSize: maxMb * 1024 * 1024,
      maxMemoryCost: 30 * 1024 * 1024,
    });
  }
}

export function getImageUrlForContext(
  image: BreedImage,
  context: 'list' | 'gallery' | 'fullscreen'
): string | null {
  if (context === 'list') {
    return image.thumb ?? image.medium ?? image.url ?? image.large;
  }
  if (context === 'gallery') {
    return image.medium ?? image.url ?? image.thumb ?? image.large;
  }
  return image.large ?? image.url ?? image.medium ?? image.thumb;
}

export async function enforceImageCacheCap(
  maxMb: number = env.imageCacheMaxMb
): Promise<boolean> {
  const maxBytes = maxMb * 1024 * 1024;
  const entries = await getImageCacheEntries();
  const totalBytes = entries.reduce((sum, entry) => sum + entry.bytes, 0);

  if (totalBytes <= maxBytes) {
    return false;
  }

  await Image.clearDiskCache();
  await clearImageCacheEntries();
  return true;
}

export async function prefetchThumbnails(
  breeds: Breed[],
  options?: { batchSize?: number }
): Promise<void> {
  const urls = Array.from(
    new Set(
      breeds
        .map((b) => b.thumbUrl)
        .filter((url): url is string => Boolean(url))
    )
  );

  if (urls.length === 0) return;

  await enforceImageCacheCap();

  const batchSize = Math.max(1, options?.batchSize ?? DEFAULT_PREFETCH_BATCH_SIZE);
  for (let i = 0; i < urls.length; i += batchSize) {
    const chunk = urls.slice(i, i + batchSize);
    try {
      await Image.prefetch(chunk, 'disk');
      const now = Date.now();
      await recordImageCacheAccessBatch(
        chunk.map((url) => ({
          url,
          bytes: ESTIMATED_THUMB_BYTES,
          last_access: now,
        }))
      );
    } catch (error) {
      console.warn('[imageCache] Failed to prefetch thumbnail batch:', error);
    }
  }

  await enforceImageCacheCap();
}

export async function markImageAccessed(
  url: string,
  variant: 'list' | 'gallery' | 'fullscreen'
): Promise<void> {
  const estimatedBytes =
    variant === 'list'
      ? ESTIMATED_THUMB_BYTES
      : variant === 'gallery'
        ? ESTIMATED_MEDIUM_BYTES
        : ESTIMATED_LARGE_BYTES;

  await recordImageCacheAccess(url, estimatedBytes);
  await enforceImageCacheCap();
}
