
## 2026-03-21 - Subtitle Lookup Optimization
**Learning:** Linear search in high-frequency event listeners (like `timeUpdate`) is a significant bottleneck, especially with large datasets like long movie subtitles (~3000+ entries). O(1) fast-path for sequential playback combined with O(log n) binary search for random access provides the best performance balance.
**Action:** Always prefer index hints and binary search for lookups in playback progress events.
