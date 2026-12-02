# Tripare Dog Breeds

Offline-first Dog Breed Explorer built with Expo, React Native, TypeScript (strict mode), Expo Router, `expo-sqlite`, Zustand, TanStack Query, FlashList, and `expo-image`.

## Quick Start

```bash
npm install
cp .env.example .env
npm run ios   # or: npm run android
```

Prebuilt Android APK (`arm64-v8a`): [Download v1.0.0](https://github.com/himanshu8443/tripare-dog-breeds/releases/tag/v1.0.0)

## Architecture Overview

`tripare-dog-breeds` is structured as an offline-first mobile client around the Dog API v2 (`https://dogapi.dog/api/v2`). On launch, the app immediately hydrates its normalized Zustand store (`breedsById`, `groupsById`) from a local `expo-sqlite` database (`tripare_dog_breeds.db` in WAL mode), allowing all 283 breeds to render without waiting for the network.

When cached data is missing or stale (older than `EXPO_PUBLIC_STALE_TIME_MS`, default 1 hour), the sync engine fetches `/groups` and all 6 paginated `/breeds` pages (48 records/page) with concurrency capped at 3, validates payloads with Zod, merges records by ID, and persists them transactionally to SQLite. Network connectivity changes (`NetInfo`) and foreground transitions (`AppState`) trigger automatic background resyncs when stale or after partial failures.

The UI layer uses Expo Router typed routes (`app/index.tsx` and `app/breed/[id].tsx`), `@shopify/flash-list` with precomputed flat `BreedListItem` view-models for smooth scrolling, and `expo-image` with a thumb-only list caching policy that upgrades to `medium` in the detail/gallery view and `large` only on full-screen tap.

### Data Flow: API → Cache → UI

```mermaid
flowchart LR
  API["Dog API v2\n/breeds (6 pages) & /groups"] --> Client["fetchJson + Zod\n(retry/backoff)"]
  Client --> Cache["expo-sqlite\n(breeds, groups, sync_meta, image_cache)"]
  Cache --> Store["Zustand Store\n(normalized by id)"]
  Store --> UI["FlashList & Detail Tabs\n(BreedListItem + expo-image)"]

  NetInfo["NetInfo / AppState"] --> Sync["syncEngine.ts"]
  Sync --> Client
  Sync --> Cache
```

## Key Technical Decisions

- **State Management (Zustand):** Chosen over Redux Toolkit and React Context for minimal boilerplate, imperative `getState()` access from `syncEngine.ts`, and selector-based subscriptions over a normalized `breedsById` / `groupsById` store.
- **Database (`expo-sqlite`):** Chosen over AsyncStorage and WatermelonDB for exclusive transactional prepared-statement upserts (`withExclusiveTransactionAsync`), indexed filter columns (`group_id`, `size_band`, `coat_length`, `hypoallergenic`), and `PRAGMA user_version` migrations while keeping full breed JSON in `data_json`.
- **Offline Sync Strategy:** Hydrate-first from SQLite, staleness check (`isDataStale`), connectivity pre-check (`NetInfo.fetch()`), page-1 discovery followed by 3-concurrent page fetches (`fetchAllBreeds`), ID-based deduplication, chunked thumbnail prefetching, and `SyncStatusBar` banners for offline mode and partial page failures with one-tap retry.

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) and [docs/DECISIONS.md](./docs/DECISIONS.md) for full details.

## Performance Report

- **Android JS Bundle Size:** `2.29 MiB` (`1,401` modules) analyzed via `npm run analyze:bundle`. Top packages: `react-native` (`598.0 KB`, `25.5%`), `zod` (`494.0 KB`, `21.1%`), and `expo-router` (`472.6 KB`, `20.2%`).
- **Cold Start (cached SQLite data):** `131 ms` average across 3 cold starts (`138 ms`, `128 ms`, `127 ms`) on Android.
- **Frame Timing & FPS (283-breed list scroll):** `0 / 842` janky frames (`0.00%`); 50th/90th/95th percentile `7 ms`, 99th percentile `9 ms` ([docs/images/profiler.png](./docs/images/profiler.png)).
- **Memory Usage (during scroll):** `107.2 MB` idle PSS → `151.0 MB` peak PSS while scrolling rapidly through all 283 breeds ([docs/images/memory.png](./docs/images/memory.png)).

See [docs/PERFORMANCE.md](./docs/PERFORMANCE.md) for the full breakdown.

## Screenshots

| Breed List (Light) | Breed List (Dark) | Filters Applied |
| --- | --- | --- |
| ![Breed List Light](./docs/images/list-light.png) | ![Breed List Dark](./docs/images/list-dark.png) | ![Filters Applied](./docs/images/filters.png) |

| Detail Traits | Detail Gallery | Offline Banner |
| --- | --- | --- |
| ![Detail Traits](./docs/images/detail-traits.png) | ![Detail Gallery](./docs/images/detail-gallery.png) | ![Offline Banner](./docs/images/offline-banner.png) |

## Testing

### Unit Tests, Typecheck & Lint

```bash
npm test
npm run typecheck
npm run lint
```

### E2E Tests (Maestro)

```bash
maestro test .maestro
```

The critical flow in [.maestro/critical-flow.yaml](./.maestro/critical-flow.yaml) launches the app, waits for the breed list, searches `"Affen"`, opens `Affenpinscher`, verifies the Overview tab, and switches through Traits and Gallery.

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [Technical Decisions](./docs/DECISIONS.md)
- [Performance Report](./docs/PERFORMANCE.md)
