## 2026-04-01 - Subtitle Lookup Optimization
**Learning:** High-frequency events (like `timeUpdate` in `PlayerContext`) with linear searches on large datasets (subtitles) cause measurable CPU overhead. Binary search combined with an index-hinted fast-path for sequential access provides a massive speedup (~12-30x) for continuous playback.
**Action:** Always prefer O(1) or O(log n) lookups for any logic triggered by high-frequency events like frame updates or video progress updates.
