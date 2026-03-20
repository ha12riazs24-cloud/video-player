## 2025-05-15 - Subtitle Lookup Optimization
**Learning:** Linear search ($O(n)$) for subtitles in a video player is a significant bottleneck as the number of entries grows (e.g., 10,000+). Implementing binary search ($O(\log n)$) and an $O(1)$ fast-path for sequential access (using the last found index as a hint) drastically reduces lookup time during playback and seeking.
**Action:** Always prefer $O(\log n)$ or $O(1)$ lookup strategies for high-frequency events like `timeUpdate` in video players.
