# Architecture

## System Design

`tripare-dog-breeds` is an offline-first Expo / React Native mobile application (TypeScript strict mode) backed by the Dog API v2 (`https://dogapi.dog/api/v2`). The app separates concerns into four layers:

1. **API & Validation (`src/api/`)**: Fetches paginated breeds, single breed details, and breed groups with retry/exponential backoff and validates payloads at runtime using Zod schemas before normalizing into domain models.
2. **Persistence (`src/db/`)**: Stores normalized breeds, groups, sync metadata, and image cache tracking in a local `expo-sqlite` database (`tripare_dog_breeds.db`) configured in WAL mode.
3. **State & Sync (`src/store/`, `src/sync/`, `src/images/`)**: Hydrates a normalized Zustand store from SQLite on startup, coordinates background/manual/reconnection syncs with TanStack Query + NetInfo + AppState, and enforces disk image cache caps.
4. **UI & Navigation (`app/`, `src/components/`, `src/theme/`)**: Uses Expo Router typed routes for the breed list (`app/index.tsx`) and breed detail (`app/breed/[id].tsx`) screens, `@shopify/flash-list` for 60fps virtualized rendering, and `expo-image` for disk-cached thumbnails and on-demand gallery upgrades.

## Module Map

| Path | Responsibility |
| --- | --- |
| `app/_layout.tsx` | Root `SafeAreaProvider`, `QueryClientProvider`, `ThemeProvider`, outer `ErrorBoundary`, `configureImageCache()`, and Expo Router `Stack` navigator |
| `app/index.tsx` | Breed list screen: `SyncStatusBar`, `BreedListControls`, sectioned `FlashList`, `FilterModal`, error boundaries |
| `app/breed/[id].tsx` | Breed detail screen: hero card, SQLite offline fallback, `useQuery` single-breed refresh, `Overview` / `Traits` / `Gallery` tabs, outer error boundary |
| `src/api/client.ts` | `fetchJson` with `AbortController` timeout (`15s`), retry (`maxRetries = 3`), and exponential backoff + jitter |
| `src/api/schemas.ts` | Zod schemas for Dog API v2 breed list, single breed, and group list responses |
| `src/api/normalize.ts` | Converts validated API records into strict `Breed` and `BreedGroup` domain objects |
| `src/api/breeds.ts` | `fetchAllBreeds` (6-page fetch with concurrency 3), `fetchBreed`, `fetchGroups` |
| `src/db/schema.ts` | SQLite connection singleton, WAL pragma, `busy_timeout = 5000`, and `PRAGMA user_version` migrations |
| `src/db/repository.ts` | Exclusive transactional `upsertBreeds`, `upsertGroups`, `recordImageCacheAccessBatch`, queries, and `sync_meta` operations |
| `src/domain/types.ts` | Domain types (`Breed`, `BreedGroup`, `BreedTraits`, `BreedImage`, `SizeBand`, `CoatLength`) |
| `src/domain/sizeBand.ts` | `deriveSizeBand` bucketing breeds into `small` / `medium` / `large` / `giant` / `unknown` |
| `src/domain/filters.ts` | Multi-criteria filtering (query, groups, sizes, coat length + wire coat type, hypoallergenic, trait thresholds) and grouping |
| `src/domain/listViewModel.ts` | Precomputes flat `BreedListItem` view-models and sectioned `FlashList` rows |
| `src/store/breedStore.ts` | Normalized Zustand store (`breedsById`, `breedIds`, `groupsById`, `groupIds`, filters, sync status) |
| `src/sync/syncEngine.ts` | Hydration, staleness check, offline-guarded `syncNow`, NetInfo/AppState listeners, and `useBreedsSync` hook |
| `src/images/imageCache.ts` | iOS cache configuration, context-based URL selection (`list` / `gallery` / `fullscreen`), chunked prefetching, and cap enforcement |
| `src/components/BreedListControls.tsx` | Debounced search bar, filter modal trigger with active badge, result count, and clear-all action |
| `src/components/BreedSectionHeader.tsx` | Memoized group section header showing group name and breed count |
| `src/components/BreedListEmptyState.tsx` | Empty/offline state card with Sync now or Clear filters action |
| `src/components/BreedRow.tsx` | Memoized `FlashList` row rendering thumbnail, name, group/size, and up to 3 temperament tags |
| `src/components/FilterModal.tsx` | Multi-select filter modal for group, size, coat length, hypoallergenic, and trait minimums |
| `src/components/SyncStatusBar.tsx` | Displays live relative last-synced timestamp, syncing spinner, offline banner, and partial-failure retry banner |
| `src/components/ErrorBoundary.tsx` | Theme-aware React error boundary with retry callback |
| `src/components/breed/*` | `OverviewTab`, `TraitsTab`, `GalleryTab`, and `FullScreenImageModal` (with attribution and links) |
| `src/config/env.ts` | Typed access to `EXPO_PUBLIC_*` environment variables with defaults |
| `src/hooks/useDebouncedValue.ts` | Generic debounce hook (300 ms used for search input) |
| `src/theme/*` | Light/dark theme tokens and `ThemeProvider` |
| `src/utils/time.ts` | Relative time formatting (`formatRelativeTime`) |

## Data Flow

```mermaid
flowchart LR
  API["Dog API v2\n/breeds & /groups"] --> Client["fetchJson\n(timeout + retry/backoff)"]
  Client --> Zod["Zod Schemas &\nnormalize.ts"]
  Zod --> SQLite["expo-sqlite\n(tripare_dog_breeds.db)"]
  SQLite --> Store["Zustand Store\n(breedsById, groupsById)"]
  Store --> VM["buildSectionedBreedRows\n(BreedListItem)"]
  VM --> UI["FlashList & Detail UI"]

  NetInfo["NetInfo\n(connectivity)"] --> Sync["syncEngine.ts\n(onlineManager + syncNow)"]
  AppState["AppState\n(foreground)"] --> Sync
  Sync --> Client
  Sync --> SQLite
```

## SQLite Schema & Migrations

Database file: `tripare_dog_breeds.db` opened with `PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;`. On any transient open/migration error, `dbPromise` resets to `null` so subsequent calls can recover cleanly. Multi-row writes (`upsertBreeds`, `upsertGroups`, and `recordImageCacheAccessBatch`) execute inside `withExclusiveTransactionAsync` to avoid overlapping transaction conflicts.

### Tables

- **`groups`**
  - `id TEXT PRIMARY KEY NOT NULL`
  - `name TEXT NOT NULL`
- **`breeds`**
  - `id TEXT PRIMARY KEY NOT NULL`
  - `name TEXT NOT NULL`
  - `name_lower TEXT NOT NULL`
  - `group_id TEXT`
  - `size_band TEXT NOT NULL`
  - `coat_length TEXT NOT NULL`
  - `hypoallergenic INTEGER NOT NULL DEFAULT 0`
  - `good_with_children REAL`
  - `good_with_dogs REAL`
  - `good_with_strangers REAL`
  - `thumb_url TEXT`
  - `search_text TEXT NOT NULL`
  - `data_json TEXT NOT NULL`
  - `updated_at INTEGER NOT NULL`
- **`sync_meta`**
  - `key TEXT PRIMARY KEY NOT NULL` (`last_synced_at`, `last_error`)
  - `value TEXT`
- **`image_cache`**
  - `url TEXT PRIMARY KEY NOT NULL`
  - `bytes INTEGER NOT NULL`
  - `last_access INTEGER NOT NULL`

### Indexes

- `idx_breeds_group_id` on `breeds(group_id)`
- `idx_breeds_size_band` on `breeds(size_band)`
- `idx_breeds_coat_length` on `breeds(coat_length)`
- `idx_breeds_hypoallergenic` on `breeds(hypoallergenic)`

### Migration Approach

`migrateDb(db)` in `src/db/schema.ts` queries `PRAGMA user_version`. When `currentVersion < 1`, `migrateToV1(db)` executes the `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS` statements and sets `PRAGMA user_version = 1` (`LATEST_VERSION`). Future schema changes increment `LATEST_VERSION` and add sequential `if (currentVersion < N)` blocks.

## Sync Lifecycle

1. **Hydrate First**: On mount, `useBreedsSync()` triggers `hydrateStoreFromDb()` once (if not yet hydrated), which reads `breeds`, `groups`, `last_synced_at`, and `last_error` in parallel from SQLite, populates `useBreedStore`, and marks `isHydrated = true`. Cached data renders immediately without waiting for the network.
2. **Stale & Offline Check**: `isDataStale(lastSyncedAt, env.staleTimeMs)` compares `Date.now() - lastSyncedAt >= staleTimeMs` (default `3,600,000` ms / 1 hour, or `true` if never synced). If stale or `lastError !== null`, `syncNow()` runs — checking `NetInfo.fetch()` first so offline launches skip doomed retries and avoid overwriting cached state with redundant network errors.
3. **6-Page Parallel Fetch (Concurrency 3)**: `fetchAllBreeds()` requests page `1` (`page[size]=48` by default) to inspect `meta.pagination.last` (6 pages for 283 breeds). Remaining pages `2..lastPage` are queued through `runWithConcurrency(tasks, 3)` so at most 3 HTTP requests run concurrently.
4. **Merge by ID & Prefetch Thumbnails**: All fetched pages are merged into a `Map<string, Breed>` keyed by `breed.id` to deduplicate records across pages, then persisted atomically via `upsertBreeds` and `upsertGroups` (`INSERT OR REPLACE` inside `db.withExclusiveTransactionAsync`). When breeds sync, `prefetchThumbnails()` warms disk-cached list thumbnails in sequential chunks of `16` and records batch entries in `image_cache`.
5. **Partial Failure Handling & Banner**:
   - If page 1 fails, `fetchAllBreeds()` returns `{ breeds: [], failedPages: [1], totalRecords: null }`.
   - If any of pages `2..lastPage` fail, their page numbers are collected in `failedPages` while successful pages are still persisted and merged with existing cached rows.
   - `syncNow()` only advances `lastSyncedAt` when the full sync succeeds without partial errors; otherwise it preserves the previous `lastSyncedAt` and stores the error in `sync_meta` (`last_error`) and Zustand `lastError`.
   - `SyncStatusBar` renders an alert banner (`"Some data failed to load — showing cached data"`) with a **Retry** button, alongside an `"Offline — showing cached data"` warning banner when `NetInfo` reports disconnected/unreachable, and refreshes the `"Last synced X ago"` timestamp every 60 seconds and on foreground return.
6. **Reconnection & Focus Sync**: `setupNetworkAndFocusSync()` wires `NetInfo` to TanStack Query's `onlineManager` and `AppState` to `focusManager`. Both connectivity transitions (`wasConnected === false` → `isOnline === true`) and foreground returns (`AppState` → `'active'`) trigger `syncNow()` automatically if hydrated data is stale or `lastError !== null`.

## Error Boundary Placement

`ErrorBoundary` (`src/components/ErrorBoundary.tsx`) wraps major feature surfaces independently so a render failure in one area does not crash the whole app:
- `app/_layout.tsx`:
  - Root boundary around `RootNavigator` (`title="Application error"`, `fullScreen`).
- `app/index.tsx`:
  - Outer boundary around `BreedListContent` (`title="Unable to load breed list"`, `fullScreen`).
  - Dedicated boundary around `FilterModal` (`title="Filters unavailable"`, `onRetry={() => setFilterModalOpen(false)}`).
- `app/breed/[id].tsx`:
  - Outer boundary around `BreedDetailContent` (`title="Unable to load breed details"`, `fullScreen`).
  - Individual boundaries around each detail tab: `OverviewTab` (`"Unable to display overview"`), `TraitsTab` (`"Unable to display traits"`), and `GalleryTab` (`"Unable to display gallery"`).
