## 2025-05-15 - Subtitle Lookup Optimization
**Learning:** High-frequency events like `timeUpdate` in a video player (firing up to 60 times per second) can cause severe performance degradation if they trigger React state updates on every call, especially when searching through large datasets (subtitles) with O(n) complexity.
**Action:** Always guard state updates in high-frequency listeners to only trigger when the data actually changes. Use O(log n) search (binary search) for lookups in sorted datasets, and implement O(1) fast-paths with index hints for sequential data processing.
