import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { fetchAllBreeds, fetchGroups } from '../api/breeds';
import { env } from '../config/env';
import {
  getAllBreeds,
  getAllGroups,
  getMeta,
  setMeta,
  upsertBreeds,
  upsertGroups,
} from '../db/repository';
import { prefetchThumbnails } from '../images/imageCache';
import { useBreedStore } from '../store/breedStore';

const META_LAST_SYNCED_AT = 'last_synced_at';
const META_LAST_ERROR = 'last_error';

export interface SyncResult {
  syncedAt: number | null;
  failedPages: number[];
  error: string | null;
}

export function isDataStale(
  lastSyncedAt: number | null,
  staleTimeMs: number = env.staleTimeMs,
  now: number = Date.now()
): boolean {
  if (lastSyncedAt === null) return true;
  return now - lastSyncedAt >= staleTimeMs;
}

export async function hydrateStoreFromDb(): Promise<{
  hasData: boolean;
  lastSyncedAt: number | null;
}> {
  const [breeds, groups, rawSyncedAt, lastError] = await Promise.all([
    getAllBreeds(),
    getAllGroups(),
    getMeta(META_LAST_SYNCED_AT),
    getMeta(META_LAST_ERROR),
  ]);

  const parsedSyncedAt = rawSyncedAt ? Number.parseInt(rawSyncedAt, 10) : null;
  const lastSyncedAt =
    parsedSyncedAt !== null && Number.isFinite(parsedSyncedAt) ? parsedSyncedAt : null;

  const store = useBreedStore.getState();
  store.setCatalog(breeds, groups);
  store.setSyncStatus({ lastSyncedAt, lastError });
  store.setHydrated(true);

  return { hasData: breeds.length > 0, lastSyncedAt };
}

export async function isDeviceOnline(): Promise<boolean> {
  try {
    const state = await NetInfo.fetch();
    return state.isConnected !== false && state.isInternetReachable !== false;
  } catch {
    return true;
  }
}

export async function syncNow(
  options?: { checkConnectivity?: boolean }
): Promise<SyncResult> {
  const store = useBreedStore.getState();
  if (store.isSyncing) {
    return {
      syncedAt: store.lastSyncedAt,
      failedPages: [],
      error: store.lastError,
    };
  }

  if (options?.checkConnectivity !== false && !(await isDeviceOnline())) {
    return {
      syncedAt: store.lastSyncedAt,
      failedPages: [],
      error: store.lastError,
    };
  }

  store.setSyncStatus({ isSyncing: true });

  try {
    const [groupsResult, breedsResult] = await Promise.allSettled([
      fetchGroups(),
      fetchAllBreeds(),
    ]);

    const groups = groupsResult.status === 'fulfilled' ? groupsResult.value : [];
    const breedsPayload =
      breedsResult.status === 'fulfilled'
        ? breedsResult.value
        : { breeds: [], failedPages: [1], totalRecords: null };

    if (groups.length > 0) {
      await upsertGroups(groups);
    }
    if (breedsPayload.breeds.length > 0) {
      await upsertBreeds(breedsPayload.breeds);
    }

    const failedPages = breedsPayload.failedPages;
    const hasPartialError =
      failedPages.length > 0 || groupsResult.status === 'rejected';

    let errorMessage: string | null = null;
    if (failedPages.length > 0) {
      errorMessage =
        breedsPayload.breeds.length === 0
          ? 'Failed to fetch breeds'
          : `Partial sync failure on page(s): ${failedPages.join(', ')}`;
    } else if (groupsResult.status === 'rejected') {
      errorMessage = 'Failed to fetch breed groups';
    }

    const syncedAt =
      !hasPartialError && breedsPayload.breeds.length > 0
        ? Date.now()
        : store.lastSyncedAt;

    if (syncedAt !== null) {
      await setMeta(META_LAST_SYNCED_AT, String(syncedAt));
    }
    await setMeta(META_LAST_ERROR, errorMessage);

    const [allBreeds, allGroups] = await Promise.all([
      getAllBreeds(),
      getAllGroups(),
    ]);

    store.setCatalog(allBreeds, allGroups);
    store.setSyncStatus({
      isSyncing: false,
      lastSyncedAt: syncedAt,
      lastError: errorMessage,
    });

    if (allBreeds.length > 0 && breedsPayload.breeds.length > 0) {
      void prefetchThumbnails(allBreeds).catch((err) => {
        console.warn('[syncNow] Thumbnail prefetch failed:', err);
      });
    }

    return { syncedAt, failedPages, error: errorMessage };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unexpected sync failure';
    try {
      await setMeta(META_LAST_ERROR, message);
    } catch (metaError) {
      console.warn('[syncNow] Failed to persist error metadata:', metaError);
    }
    store.setSyncStatus({ isSyncing: false, lastError: message });
    return {
      syncedAt: store.lastSyncedAt,
      failedPages: [],
      error: message,
    };
  }
}

export function setupNetworkAndFocusSync(): () => void {
  let wasConnected: boolean | null = null;
  let netUnsubscribe: (() => void) | null = null;

  onlineManager.setEventListener((setOnline) => {
    netUnsubscribe = NetInfo.addEventListener((state) => {
      const isOnline = Boolean(state.isConnected && state.isInternetReachable !== false);
      setOnline(isOnline);

      if (isOnline && wasConnected === false) {
        const { lastSyncedAt, lastError } = useBreedStore.getState();
        if (isDataStale(lastSyncedAt) || lastError !== null) {
          void syncNow();
        }
      }
      wasConnected = isOnline;
    });
    return () => {
      netUnsubscribe?.();
      netUnsubscribe = null;
    };
  });

  const onAppStateChange = (status: AppStateStatus) => {
    const isActive = status === 'active';
    focusManager.setFocused(isActive);
    if (isActive) {
      const { isHydrated, lastSyncedAt, lastError } = useBreedStore.getState();
      if (isHydrated && (isDataStale(lastSyncedAt) || lastError !== null)) {
        void syncNow();
      }
    }
  };
  const appStateSub = AppState.addEventListener('change', onAppStateChange);

  return () => {
    netUnsubscribe?.();
    netUnsubscribe = null;
    appStateSub.remove();
  };
}

export function useBreedsSync() {
  const isHydrated = useBreedStore((s) => s.isHydrated);
  const isSyncing = useBreedStore((s) => s.isSyncing);
  const lastSyncedAt = useBreedStore((s) => s.lastSyncedAt);
  const lastError = useBreedStore((s) => s.lastError);

  useEffect(() => {
    return setupNetworkAndFocusSync();
  }, []);

  const query = useQuery({
    queryKey: ['breeds', 'sync'],
    queryFn: async () => {
      const currentState = useBreedStore.getState();
      if (!currentState.isHydrated) {
        await hydrateStoreFromDb();
      }
      const { lastSyncedAt: cachedSyncedAt, lastError: cachedLastError } =
        useBreedStore.getState();
      if (isDataStale(cachedSyncedAt) || cachedLastError !== null) {
        return syncNow();
      }
      return {
        syncedAt: cachedSyncedAt,
        failedPages: [],
        error: cachedLastError,
      };
    },
    staleTime: env.staleTimeMs,
    retry: false,
  });

  return {
    isHydrated,
    isSyncing: isSyncing || query.isFetching,
    lastSyncedAt,
    lastError,
    syncNow,
    isStale: isDataStale(lastSyncedAt),
  };
}
