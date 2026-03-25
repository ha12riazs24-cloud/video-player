## 2025-05-15 - Subtitle Lookup Optimization
**Learning:** High-frequency events like `timeUpdate` (which can fire every ~16ms-100ms) that perform O(n) lookups on large datasets (e.g., 10k subtitles) create significant CPU overhead. Binary search (O(log n)) combined with a sequential index hint (O(1)) reduces lookup time by over 10x-20x.
**Action:** Always use index hints for sequential data lookups in high-frequency event listeners.
