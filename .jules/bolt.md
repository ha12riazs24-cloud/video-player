# Bolt's Journal - Performance Learnings

## 2025-05-15 - Subtitle Lookup Optimization
**Learning:** Linear search for subtitle lookups (O(n)) can be a bottleneck as the number of entries grows, especially on high-frequency `timeUpdate` events. Implementing binary search (O(log n)) provides a significant speedup (~14x for 5000 entries). Adding a fast-path for sequential playback with index tracking (O(1)) further improves performance (~17x speedup overall for sequential lookups).
**Action:** Always prefer indexed lookups or binary search for time-series data like subtitles or keyframes.
