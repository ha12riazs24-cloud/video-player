## 2025-05-22 - Subtitle Lookup Optimization
**Learning:** High-frequency events like `timeUpdate` (triggered every ~250ms in `expo-video`) create a performance bottleneck if paired with linear $O(n)$ searches on large datasets (like SRT files with 2000+ entries). Sequential playback allows for an $O(1)$ "index hint" optimization which is significantly more efficient than $O(\log n)$ binary search.
**Action:** Always prioritize $O(1)$ fast-paths with index hints for high-frequency sequential lookups in playback contexts. Reset hints on context changes (video/track/subtitle swaps).
