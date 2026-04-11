# Bolt's Journal - Critical Learnings

## 2025-05-14 - Subtitle Lookup Bottleneck
**Learning:** High-frequency `timeUpdate` events (often 60fps) trigger linear O(n) subtitle lookups, which becomes expensive with large SRT files (thousands of entries).
**Action:** Implement O(log n) binary search with an O(1) fast-path for sequential playback, and use refs to prevent redundant React state updates if the subtitle remains the same.
