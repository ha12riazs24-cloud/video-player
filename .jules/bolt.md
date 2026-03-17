## 2025-05-15 - [Subtitle Lookup Optimization]
**Learning:** Linear lookup in high-frequency events (like `timeUpdate` in a video player) becomes a bottleneck when data size (subtitles) grows. Binary search reduces this to O(log n), but since video playback is mostly sequential, an O(1) fast-path check for the same or next entry provides the most significant win.

**Action:** Always consider temporal locality in high-frequency lookups and implement fast-paths for sequential data access.
