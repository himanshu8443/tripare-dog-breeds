import { Image } from 'expo-image';
import {
  clearImageCacheEntries,
  getImageCacheEntries,
  recordImageCacheAccess,
  recordImageCacheAccessBatch,
} from '../db/repository';
import type { Breed, BreedImage } from '../domain/types';
import {
  enforceImageCacheCap,
  getImageUrlForContext,
  prefetchThumbnails,
} from '../images/imageCache';

jest.mock('expo-image', () => ({
  Image: {
    clearDiskCache: jest.fn(async () => true),
    prefetch: jest.fn(async () => true),
    configureCache: jest.fn(),
  },
}));

jest.mock('../db/repository', () => ({
  clearImageCacheEntries: jest.fn(async () => {}),
  getImageCacheEntries: jest.fn(async () => []),
  recordImageCacheAccess: jest.fn(async () => {}),
  recordImageCacheAccessBatch: jest.fn(async () => {}),
}));

function makeBreedWithThumb(id: string, thumbUrl: string | null): Breed {
  return {
    id,
    name: `Breed ${id}`,
    description: '',
    life: { min: 10, max: 14 },
    maleWeight: { min: 10, max: 20 },
    femaleWeight: { min: 8, max: 18 },
    maleHeight: { min: 30, max: 40 },
    femaleHeight: { min: 28, max: 38 },
    hypoallergenic: false,
    origin: { era: null, region: null, country: null },
    coat: { type: null, colors: [], length: 'short', rawLength: 'short' },
    traits: {
      energy: 3,
      barking: 3,
      drooling: 1,
      grooming: 2,
      shedding: 2,
      temperament: [],
      trainability: 3,
      goodWithDogs: 3,
      exerciseMinutes: 30,
      apartmentFriendly: 3,
      goodWithChildren: 3,
      goodWithStrangers: 3,
    },
    otherNames: [],
    recognizedBy: [],
    sources: [],
    images: [],
    groupId: null,
    sizeBand: 'medium',
    thumbUrl,
    searchText: `breed ${id}`,
  };
}

describe('imageCache', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getImageCacheEntries as jest.Mock).mockResolvedValue([]);
  });

  it('selects appropriate URL variant per rendering context', () => {
    const img: BreedImage = {
      id: 'img-1',
      url: 'https://img.test/original.jpg',
      thumb: 'https://img.test/thumb.jpg',
      medium: 'https://img.test/medium.jpg',
      large: 'https://img.test/large.jpg',
      attribution: null,
    };

    expect(getImageUrlForContext(img, 'list')).toBe('https://img.test/thumb.jpg');
    expect(getImageUrlForContext(img, 'gallery')).toBe('https://img.test/medium.jpg');
    expect(getImageUrlForContext(img, 'fullscreen')).toBe('https://img.test/large.jpg');
  });

  it('enforces disk cache cap only when tracked bytes exceed maxMb', async () => {
    (getImageCacheEntries as jest.Mock).mockResolvedValueOnce([
      { url: 'u1', bytes: 1024 * 1024, last_access: 1 },
    ]);
    await expect(enforceImageCacheCap(5)).resolves.toBe(false);
    expect(Image.clearDiskCache).not.toHaveBeenCalled();

    (getImageCacheEntries as jest.Mock).mockResolvedValueOnce([
      { url: 'u1', bytes: 3 * 1024 * 1024, last_access: 1 },
      { url: 'u2', bytes: 3 * 1024 * 1024, last_access: 2 },
    ]);
    await expect(enforceImageCacheCap(5)).resolves.toBe(true);
    expect(Image.clearDiskCache).toHaveBeenCalledTimes(1);
    expect(clearImageCacheEntries).toHaveBeenCalledTimes(1);
  });

  it('deduplicates and prefetches thumbnails in chunks with batch SQLite recording', async () => {
    const breeds = [
      makeBreedWithThumb('1', 'https://img.test/a.jpg'),
      makeBreedWithThumb('2', 'https://img.test/b.jpg'),
      makeBreedWithThumb('3', 'https://img.test/a.jpg'),
      makeBreedWithThumb('4', null),
      makeBreedWithThumb('5', 'https://img.test/c.jpg'),
    ];

    await prefetchThumbnails(breeds, { batchSize: 2 });

    expect(Image.prefetch).toHaveBeenCalledTimes(2);
    expect(Image.prefetch).toHaveBeenNthCalledWith(
      1,
      ['https://img.test/a.jpg', 'https://img.test/b.jpg'],
      'disk'
    );
    expect(Image.prefetch).toHaveBeenNthCalledWith(
      2,
      ['https://img.test/c.jpg'],
      'disk'
    );
    expect(recordImageCacheAccessBatch).toHaveBeenCalledTimes(2);
    expect(recordImageCacheAccess).not.toHaveBeenCalled();
    expect(getImageCacheEntries).toHaveBeenCalledTimes(2);
  });
});
