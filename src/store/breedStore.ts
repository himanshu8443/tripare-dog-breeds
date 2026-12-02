import { create } from 'zustand';
import {
  DEFAULT_FILTERS,
  type BreedFilters,
  type HypoallergenicFilter,
  type TraitMinFilter,
} from '../domain/filters';
import type { Breed, BreedGroup, CoatLength, SizeBand } from '../domain/types';

export interface BreedStoreState {
  breedsById: Record<string, Breed>;
  breedIds: string[];
  groupsById: Record<string, BreedGroup>;
  groupIds: string[];
  filters: BreedFilters;
  lastSyncedAt: number | null;
  lastError: string | null;
  isHydrated: boolean;
  isSyncing: boolean;

  setCatalog: (breeds: Breed[], groups: BreedGroup[]) => void;
  upsertBreed: (breed: Breed) => void;
  setHydrated: (isHydrated: boolean) => void;
  setSyncStatus: (status: {
    isSyncing?: boolean;
    lastSyncedAt?: number | null;
    lastError?: string | null;
  }) => void;

  setQuery: (query: string) => void;
  toggleGroup: (groupId: string) => void;
  toggleSize: (size: SizeBand) => void;
  toggleCoat: (coat: CoatLength) => void;
  setHypoallergenic: (value: HypoallergenicFilter) => void;
  setTraitMin: (traitMin: TraitMinFilter) => void;
  clearFilterCriteria: () => void;
  resetFilters: () => void;
}

function toggleArrayItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export const useBreedStore = create<BreedStoreState>((set) => ({
  breedsById: {},
  breedIds: [],
  groupsById: {},
  groupIds: [],
  filters: DEFAULT_FILTERS,
  lastSyncedAt: null,
  lastError: null,
  isHydrated: false,
  isSyncing: false,

  setCatalog: (breeds, groups) => {
    const breedsById: Record<string, Breed> = {};
    const breedIds: string[] = [];
    for (const breed of breeds) {
      breedsById[breed.id] = breed;
      breedIds.push(breed.id);
    }

    const groupsById: Record<string, BreedGroup> = {};
    const groupIds: string[] = [];
    for (const group of groups) {
      groupsById[group.id] = group;
      groupIds.push(group.id);
    }

    set({ breedsById, breedIds, groupsById, groupIds });
  },

  upsertBreed: (breed) =>
    set((state) => {
      const exists = Boolean(state.breedsById[breed.id]);
      return {
        breedsById: { ...state.breedsById, [breed.id]: breed },
        breedIds: exists ? state.breedIds : [...state.breedIds, breed.id],
      };
    }),

  setHydrated: (isHydrated) => set({ isHydrated }),

  setSyncStatus: (status) =>
    set((state) => ({
      isSyncing: status.isSyncing ?? state.isSyncing,
      lastSyncedAt:
        status.lastSyncedAt !== undefined ? status.lastSyncedAt : state.lastSyncedAt,
      lastError:
        status.lastError !== undefined ? status.lastError : state.lastError,
    })),

  setQuery: (query) =>
    set((state) => ({ filters: { ...state.filters, query } })),

  toggleGroup: (groupId) =>
    set((state) => ({
      filters: {
        ...state.filters,
        groups: toggleArrayItem(state.filters.groups, groupId),
      },
    })),

  toggleSize: (size) =>
    set((state) => ({
      filters: {
        ...state.filters,
        sizes: toggleArrayItem(state.filters.sizes, size),
      },
    })),

  toggleCoat: (coat) =>
    set((state) => ({
      filters: {
        ...state.filters,
        coats: toggleArrayItem(state.filters.coats, coat),
      },
    })),

  setHypoallergenic: (hypoallergenic) =>
    set((state) => ({
      filters: { ...state.filters, hypoallergenic },
    })),

  setTraitMin: (traitMin) =>
    set((state) => ({
      filters: { ...state.filters, traitMin },
    })),

  clearFilterCriteria: () =>
    set((state) => ({
      filters: {
        ...DEFAULT_FILTERS,
        query: state.filters.query,
      },
    })),

  resetFilters: () => set({ filters: DEFAULT_FILTERS }),
}));
