# Bolt Journal - Performance Learnings

## 2025-05-15 - [Algorithmic Optimization for Subtitle Lookup]
**Learning:** For high-frequency playback events (like `timeUpdate`), even simple linear searches can become a bottleneck when data scales (e.g., 5000+ subtitles). Binary search (O(log n)) combined with a temporal fast-path (O(1)) check yields massive improvements (from ~950ms to ~10ms in benchmarks).

**Action:** Always consider the frequency of execution and the scalability of the data structure. Use temporal locality (fast-path) for continuous data streams like video playback.

## 2025-05-15 - [State Management in Expo/React Native]
**Learning:** In high-frequency updates, `useRef` for data and `useState` only for what must trigger a re-render is critical. The `PlayerContext` already follows this pattern, which makes integrating algorithmic optimizations straightforward.

**Action:** Continue using `Ref` for high-frequency data access in hot paths.
