# Technical Decisions

## Expo vs Bare React Native

**Choice:** Managed Expo (SDK 58) with Continuous Native Generation (CNG).

**Rationale:**
- First-class packages (`expo-router`, `expo-sqlite`, `expo-image`, `expo-constants`) integrate cleanly without manual Xcode/Gradle maintenance.
- `app.json` configures plugins (`expo-router`, `expo-sqlite`, `expo-image`), `userInterfaceStyle: "automatic"`, and `experiments.typedRoutes: true` declaratively.
- Still supports custom native builds (`expo run:android` / `expo run:ios`) or EAS Build whenever needed.

## State Management: Zustand vs Redux Toolkit / Jotai / Context

**Choice:** Zustand (`src/store/breedStore.ts`) with a normalized entity map (`breedsById`, `breedIds`, `groupsById`, `groupIds`).

**Rationale:**
- **vs Redux Toolkit:** Avoids slice/action boilerplate for a single-domain catalog + filter state while still providing O(1) normalized lookups (`breedsById[id]`) and selector-based subscriptions (`useBreedStore((s) => s.filters)`).
- **vs Jotai:** A centralized store with `getState()` makes imperative coordination from `syncEngine.ts` (hydration, `setSyncStatus`, `setCatalog`) straightforward without React hook context.
- **vs React Context + Reducer:** Context re-renders all consumers when any field changes; Zustand selectors isolate `SyncStatusBar`, `FilterModal`, and `BreedDetailScreen` from unrelated updates.

## Local Persistence: `expo-sqlite` vs AsyncStorage / WatermelonDB

**Choice:** `expo-sqlite` (`src/db/schema.ts`, `src/db/repository.ts`) in WAL mode.

**Rationale:**
- **vs AsyncStorage:** Storing 283 rich breed JSON objects in a single AsyncStorage key causes slow full-payload serialization on every write and lacks transactions or indexes. SQLite supports `withExclusiveTransactionAsync` prepared statements, `PRAGMA busy_timeout = 5000`, indexed columns (`group_id`, `size_band`, `coat_length`, `hypoallergenic`), and `PRAGMA user_version` migrations.
- **vs WatermelonDB:** WatermelonDB adds native JSI setup and decorator/model boilerplate that is unnecessary for a 283-record catalog read into memory once on startup.

## API Layer: TanStack Query + Custom `fetchJson` Retry/Backoff

**Choice:** TanStack Query (`@tanstack/react-query`) for lifecycle/focus/online orchestration paired with a custom `fetchJson` client (`src/api/client.ts`) and Zod runtime validation (`src/api/schemas.ts`).

**Rationale:**
- `fetchJson` enforces a `15,000 ms` `AbortController` timeout per attempt and retries up to `3` times on network errors, HTTP `429`, or `5xx` responses using exponential backoff with jitter (`baseDelayMs * 2^attempt + random * baseDelayMs * 0.5`, `baseDelayMs = 300 ms`). Non-retryable `4xx` responses fail fast.
- TanStack Query is configured with `retry: false` (both in `app/_layout.tsx` and `useBreedsSync` / `app/breed/[id].tsx`) so Query does not stack additional retries on top of `fetchJson`'s exponential backoff.
- `fetchAllBreeds` (`src/api/breeds.ts`) fetches page 1 first to discover `meta.pagination.last`, then fetches remaining pages with concurrency capped at `3` (`runWithConcurrency`), collecting `failedPages` so partial failures still yield usable data.
- `app/breed/[id].tsx` checks Zustand and falls back to SQLite (`getBreed` / `getAllGroups`) for offline deep links while using `useQuery` (`['breed', breedId]`, `retry: false`) to refresh an individual breed from `/breeds/:id` and update both SQLite and Zustand.

## Navigation: Expo Router Typed Routes

**Choice:** Expo Router (`app/_layout.tsx`, `app/index.tsx`, `app/breed/[id].tsx`) with `experiments.typedRoutes: true`.

**Rationale:**
- File-based routing maps directly to the two-screen flow (`/` and `/breed/[id]`) with compile-time route parameter checking for `router.push({ pathname: '/breed/[id]', params: { id } })` and `useLocalSearchParams<{ id: string }>()`.

## List Virtualization: FlashList

**Choice:** `@shopify/flash-list` (`app/index.tsx`) with `getItemType` distinguishing `'header'` and `'item'` rows.

**Rationale:**
- Recycling cells across two distinct item types prevents unmounting/remounting native views during fast scrolling across 283 breeds + 9 group headers.

## Image Caching: `expo-image` + Thumb-Only Policy & Upgrade Rule

**Choice:** `expo-image` with `cachePolicy="disk"` and context-based variant selection (`src/images/imageCache.ts`).

**Upgrade Rule (`getImageUrlForContext`):**
- **List rows (`context: 'list'`):** `thumb` URL only (fallback `medium -> url -> large`). Prefetched in sequential chunks of `16` via `prefetchThumbnails()` (`Image.prefetch(chunk, 'disk')` + `recordImageCacheAccessBatch`) to avoid flooding sockets or SQLite connections.
- **Detail hero & Gallery tab (`context: 'gallery'`):** `medium` URL loaded on demand when the detail screen or gallery slide is viewed.
- **Full-screen modal (`context: 'fullscreen'`):** `large` URL loaded only when the user explicitly taps a gallery slide to open the full-screen modal.

**Size Cap & Eviction:**
- Bounded by `EXPO_PUBLIC_IMAGE_CACHE_MAX_MB` (default `50` MB).
- On iOS, `configureImageCache()` sets `Image.configureCache({ maxDiskSize, maxMemoryCost })` at startup.
- `image_cache(url, bytes, last_access)` in SQLite tracks estimated access footprint (`25 KB` thumb, `120 KB` medium, `350 KB` large). When tracked bytes exceed `maxMb * 1024 * 1024`, `enforceImageCacheCap()` invokes `Image.clearDiskCache()` and clears `image_cache`.

## Dog API v2 Coat Filter Normalization

Inspecting all 283 live Dog API v2 breed records revealed that `coat.length` only contains `short` (126), `medium` (102), `long` (50), `hairless` (4), or `undefined` (1) — `"wire"` never appears in `coat.length` and instead appears exclusively in `coat.type` (35 breeds, e.g. Affenpinscher has `coat.type = "wire"` and `coat.length = "short"`). To ensure the required **Wire** filter option works accurately, `matchesCoatFilter()` (`src/domain/filters.ts`) matches `breed.coat.length` and additionally treats `coat.type === 'wire'` as matching the `'wire'` filter chip.

## Size Band Thresholds

Derived in `src/domain/sizeBand.ts` (`deriveSizeBand`):
- **Primary (weight):** Uses `max(maleWeight.max, femaleWeight.max)` in kg (falling back to `.min` if `.max` is absent):
  - `< 10 kg` → `small`
  - `< 25 kg` → `medium`
  - `< 45 kg` → `large`
  - `>= 45 kg` → `giant`
- **Fallback (height):** When weight is missing, uses `max(maleHeight.max, femaleHeight.max)` in cm:
  - `< 30 cm` → `small`
  - `< 50 cm` → `medium`
  - `< 70 cm` → `large`
  - `>= 70 cm` → `giant`
- Otherwise → `unknown`.

## Payload Richness per Row vs Row Count

With 283 breeds, the dataset size is modest, but each raw breed record is heavy: nested `traits` (11 numeric scores + temperament array), `coat` metadata, `origin` fields, `recognized_by`, `other_names`, and up to 9 images × 4 URL variants + attribution metadata. Rendering or passing the full object graph into every list cell would inflate JS-to-native props, trigger unnecessary re-renders, and bloat image memory.

To optimize for **payload richness per row**:
1. **Precomputed flat view-model (`BreedListItem`):** `toBreedListItem()` and `buildSectionedBreedRows()` (`src/domain/listViewModel.ts`) project each `Breed` into a minimal flat object (`id`, `name`, `groupName`, `sizeLabel`, `thumbUrl`, `temperamentText` capped at 3 tags).
2. **Full JSON isolated in `data_json`:** SQLite stores the complete serialized `Breed` in `breeds.data_json` alongside indexed scalar columns (`group_id`, `size_band`, `coat_length`, `hypoallergenic`, trait scores, `name_lower`, `search_text`). Detail screens read the full `Breed` on demand without the list row ever touching nested arrays or gallery objects.
3. **Memoized rows & consistent row geometry:** `BreedRow` is wrapped in `React.memo`, uses `numberOfLines={1}` on all three text lines, and renders a fixed `56×56` thumbnail (`THUMB_SIZE = 56`) so cell layout stays predictable during `FlashList` recycling.
4. **Thumb-only in list:** List rows never request `medium` or `large` image variants, keeping memory and network usage bounded.

## Known Limitations & Assumptions

- **In-memory catalog filtering:** Because the total dataset is 283 breeds, `filterBreeds()` runs in memory over the hydrated Zustand catalog rather than issuing SQL `WHERE` queries per keystroke; if the dataset grew to 10,000+ rows, filtering should move to parameterized SQLite queries.
- **Estimated image cache accounting:** `expo-image` does not expose exact per-URL disk byte sizes cross-platform, so `imageCache.ts` uses conservative per-variant estimates (`25 KB` / `120 KB` / `350 KB`) and clears the full disk cache when the `50 MB` cap is exceeded rather than evicting individual files.
- **Single-page group fetch:** `fetchGroups()` fetches `/groups` as a single response assuming the 9 breed groups fit in one page.
