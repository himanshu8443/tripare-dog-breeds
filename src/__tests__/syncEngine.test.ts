import NetInfo from '@react-native-community/netinfo';
import { fetchAllBreeds, fetchGroups } from '../api/breeds';
import {
  getAllBreeds,
  getAllGroups,
  getMeta,
  setMeta,
  upsertBreeds,
  upsertGroups,
} from '../db/repository';
import { DEFAULT_FILTERS } from '../domain/filters';
import type { Breed, BreedGroup } from '../domain/types';
import { prefetchThumbnails } from '../images/imageCache';
import { useBreedStore } from '../store/breedStore';
import { syncNow } from '../sync/syncEngine';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: jest.fn(),
    addEventListener: jest.fn(() => jest.fn()),
  },
}));

jest.mock('../api/breeds', () => ({
  fetchAllBreeds: jest.fn(),
  fetchGroups: jest.fn(),
}));

jest.mock('../db/repository', () => ({
  getAllBreeds: jest.fn(async () => []),
  getAllGroups: jest.fn(async () => []),
  getMeta: jest.fn(async () => null),
  setMeta: jest.fn(async () => {}),
  upsertBreeds: jest.fn(async () => {}),
  upsertGroups: jest.fn(async () => {}),
}));

jest.mock('../images/imageCache', () => ({
  prefetchThumbnails: jest.fn(async () => {}),
}));

const sampleBreed: Breed = {
  id: 'b-1',
  name: 'Affenpinscher',
  description: 'Playful toy breed',
  life: { min: 14, max: 16 },
  maleWeight: { min: 4, max: 6 },
  femaleWeight: { min: 4, max: 6 },
  maleHeight: { min: 23, max: 29 },
  femaleHeight: { min: 23, max: 29 },
  hypoallergenic: true,
  origin: { era: '17th century', region: 'Central Europe', country: 'Germany' },
  coat: { type: 'wire', colors: ['black'], length: 'short', rawLength: 'short' },
  traits: {
    energy: 3,
    barking: 3,
    drooling: 1,
    grooming: 3,
    shedding: 2,
    temperament: ['Confident'],
    trainability: 3,
    goodWithDogs: 3,
    exerciseMinutes: 30,
    apartmentFriendly: 5,
    goodWithChildren: 3,
    goodWithStrangers: 2,
  },
  otherNames: ['Monkey Terrier'],
  recognizedBy: ['AKC'],
  sources: [],
  images: [],
  groupId: 'g-1',
  sizeBand: 'small',
  thumbUrl: 'https://img.test/affen-thumb.jpg',
  searchText: 'affenpinscher monkey terrier',
};

const sampleGroup: BreedGroup = {
  id: 'g-1',
  name: 'Toy Group',
  breedIds: ['b-1'],
};

describe('syncNow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useBreedStore.setState({
      breedsById: {},
      breedIds: [],
      groupsById: {},
      groupIds: [],
      filters: DEFAULT_FILTERS,
      lastSyncedAt: null,
      lastError: null,
      isHydrated: true,
      isSyncing: false,
    });
    (NetInfo.fetch as jest.Mock).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });
    (getAllBreeds as jest.Mock).mockResolvedValue([sampleBreed]);
    (getAllGroups as jest.Mock).mockResolvedValue([sampleGroup]);
    (getMeta as jest.Mock).mockResolvedValue(null);
  });

  it('skips network requests when offline without setting lastError', async () => {
    (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
      isConnected: false,
      isInternetReachable: false,
    });
    useBreedStore.setState({ lastSyncedAt: 1_700_000_000_000, lastError: null });

    const result = await syncNow();

    expect(fetchAllBreeds).not.toHaveBeenCalled();
    expect(fetchGroups).not.toHaveBeenCalled();
    expect(result).toEqual({
      syncedAt: 1_700_000_000_000,
      failedPages: [],
      error: null,
    });
    expect(useBreedStore.getState().lastError).toBeNull();
  });

  it('persists full sync, updates lastSyncedAt, and triggers thumbnail prefetch', async () => {
    (fetchGroups as jest.Mock).mockResolvedValueOnce([sampleGroup]);
    (fetchAllBreeds as jest.Mock).mockResolvedValueOnce({
      breeds: [sampleBreed],
      failedPages: [],
      totalRecords: 1,
    });

    const result = await syncNow();

    expect(upsertGroups).toHaveBeenCalledWith([sampleGroup]);
    expect(upsertBreeds).toHaveBeenCalledWith([sampleBreed]);
    expect(result.error).toBeNull();
    expect(result.failedPages).toEqual([]);
    expect(typeof result.syncedAt).toBe('number');
    expect(setMeta).toHaveBeenCalledWith('last_error', null);
    expect(prefetchThumbnails).toHaveBeenCalledWith([sampleBreed]);
    expect(useBreedStore.getState().breedIds).toEqual(['b-1']);
  });

  it('preserves previous lastSyncedAt and records error on partial page failure', async () => {
    const previousSync = 1_699_000_000_000;
    useBreedStore.setState({ lastSyncedAt: previousSync });

    (fetchGroups as jest.Mock).mockResolvedValueOnce([sampleGroup]);
    (fetchAllBreeds as jest.Mock).mockResolvedValueOnce({
      breeds: [sampleBreed],
      failedPages: [3],
      totalRecords: 283,
    });

    const result = await syncNow();

    expect(upsertBreeds).toHaveBeenCalledWith([sampleBreed]);
    expect(result.syncedAt).toBe(previousSync);
    expect(result.failedPages).toEqual([3]);
    expect(result.error).toBe('Partial sync failure on page(s): 3');
    expect(useBreedStore.getState().lastSyncedAt).toBe(previousSync);
    expect(useBreedStore.getState().lastError).toBe(
      'Partial sync failure on page(s): 3'
    );
  });
});
