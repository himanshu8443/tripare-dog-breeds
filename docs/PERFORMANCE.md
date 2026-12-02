# Performance Report

## Targets vs Status

| Metric | Target | Status | Notes |
| --- | --- | --- | --- |
| Bundle analysis (Android JS) | Documented | **Measured** | `2.29 MiB` (`2,397,528` bytes), `1,401` modules |
| Release APK size | Documented | **Measured** | `28.26 MB` (`arm64-v8a`) |
| Initial load (cached data) | `< 3s` to interactive | **Measured** | `131 ms` avg cold start (`138 ms`, `128 ms`, `127 ms`) on Android |
| List scroll FPS (283 breeds) | `60 fps` sustained | **Measured** | `0 / 842` janky frames (`0.00%`); 50th/90th/95th `7 ms`, 99th `9 ms` |
| Memory usage during scroll | `< 150 MB` | **Measured (~1 MB over at peak)** | `107.2 MB` idle PSS → `151.0 MB` peak PSS during rapid scrolling |

## Bundle Analysis

Measured using:

```bash
npm run analyze:bundle
```

Under the hood, this runs:

```bash
npx expo export --platform android --source-maps --no-bytecode
npx source-map-explorer dist/_expo/static/js/android/entry-*.js dist/_expo/static/js/android/entry-*.js.map --no-border-checks
```

### Summary

- **Total JS bundle size:** `2,397,528` bytes (`2,341.3 KB` / `2.29 MiB`)
- **Mapped bytes:** `2,294,594` bytes
- **Unmapped bytes:** `101,350` bytes
- **Module count:** `1,401` modules

### Top Packages by Size

| Package | Bytes | Size (KB) | Share |
| --- | ---: | ---: | ---: |
| `react-native` | 612,320 | 598.0 KB | 25.5% |
| `zod` | 505,810 | 494.0 KB | 21.1% |
| `expo-router` | 483,924 | 472.6 KB | 20.2% |
| App source & other (`app/`, `src/`, Metro runtime) | 250,030 | 244.2 KB | 10.4% |
| `expo` | 116,215 | 113.5 KB | 4.8% |
| `@shopify/flash-list` | 72,639 | 70.9 KB | 3.0% |
| `react-native-screens` | 63,916 | 62.4 KB | 2.7% |
| `@tanstack/query-core` | 51,950 | 50.7 KB | 2.2% |
| `@react-native/virtualized-lists` | 49,910 | 48.7 KB | 2.1% |
| `whatwg-url-minimum` | 30,230 | 29.5 KB | 1.3% |
| `expo-sqlite` | 22,255 | 21.7 KB | 0.9% |
| `@tanstack/react-query` | 15,707 | 15.3 KB | 0.7% |
| `expo-modules-core` | 15,296 | 14.9 KB | 0.6% |
| `expo-image` | 11,588 | 11.3 KB | 0.5% |
| `whatwg-fetch` | 10,027 | 9.8 KB | 0.4% |
| `react` | 8,142 | 8.0 KB | 0.3% |
| `@react-native-community/netinfo` | 7,937 | 7.8 KB | 0.3% |
| `@react-native/normalize-colors` | 7,656 | 7.5 KB | 0.3% |
| `@react-native/js-polyfills` | 7,065 | 6.9 KB | 0.3% |
| `expo-linking` | 6,900 | 6.7 KB | 0.3% |

## Frame Timing & Cold Start (283-Breed List)

![Frame Timing and Cold Start](./images/profiler.png)

### Cold Start (cached SQLite data)

Measured across 3 cold starts on Android (OnePlus CPH2767):

- **Run 1:** `138 ms`
- **Run 2:** `128 ms`
- **Run 3:** `127 ms`
- **Average:** `131 ms`

## Memory Usage During Scroll

![Memory Usage During Scroll](./images/memory.png)

Measured on Android (OnePlus CPH2767) before and after scrolling rapidly through the 283-breed list:

- **Idle (cached list loaded):** `107.2 MB` PSS (`251.2 MB` RSS)
- **Peak (after rapid scrolling):** `151.0 MB` PSS (`299.7 MB` RSS)

## FPS During Interactions

Measured via Android frame-timing profiling (`dumpsys gfxinfo`) during rapid list scrolling:

- **Total frames rendered:** `842`
- **Janky frames:** `0 (0.00%)`
- **Frame time percentiles:** 50th `7 ms`, 90th `7 ms`, 95th `7 ms`, 99th `9 ms` (well within the `16.6 ms` 60 fps budget)
- **GPU frame time percentiles:** 50th `7 ms`, 90th `7 ms`, 95th `7 ms`, 99th `7 ms`
