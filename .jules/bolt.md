## 2025-05-15 - [Subtitle Lookup Optimization]
**Learning:** High-frequency events (like `timeUpdate` in `PlayerContext`) benefit significantly from hybrid lookup strategies. O(n) linear search on ~2000 subtitles takes ~6ms, while a hybrid O(1)/O(log n) approach takes < 0.1ms. Memoizing list items like `VideoCard` is critical when global state updates at ~60fps.
**Action:** Always prioritize binary search or indexed lookups for events firing more than 10 times per second. Use `React.memo` for all list items in high-frequency contexts.
