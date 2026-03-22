## 2026-03-22 - Subtitle Lookup Algorithm Optimization
**Learning:** High-frequency events (e.g., `timeUpdate` in `PlayerContext.tsx` during video playback) can become significant bottlenecks if they perform O(n) searches on every update. Standard subtitle files (SRT) can contain thousands of entries, making a linear search inefficient.
**Action:** Use O(1) sequential index hints for normal playback and O(log n) binary search for seeking/random jumps when searching through time-sorted datasets in high-frequency event loops.
