## 2026-03-26 - Subtitle Lookup Bottleneck
**Learning:** High-frequency events like `timeUpdate` (every 250ms) were performing (n)$ linear searches through thousands of subtitle entries, leading to unnecessary CPU load.
**Action:** Implement O(1) fast-path for sequential access using a `lastSubtitleIndexRef` and fallback to O(log n) binary search for random access. Always use index hints for time-series data lookups in high-frequency loops.
