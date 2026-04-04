# Bolt's Journal

## 2025-05-22 - [Subtitle Lookup Optimization]
**Learning:** High-frequency event listeners like `timeUpdate` (which can fire 4-60+ times per second depending on the platform) become performance bottlenecks if they perform linear scans ($O(n)$) on large datasets like subtitles. Transitioning to a hybrid $O(1)$ (sequential hint) and $O(\log n)$ (binary search) approach drastically reduces CPU overhead during playback.

**Action:** Always prioritize $O(1)$ or $O(\log n)$ algorithms for logic executed within high-frequency event listeners (e.g., `timeUpdate`, `onScroll`, `onMouseMove`). Use `useRef` to store non-visual state hints that aid these optimizations without triggering re-renders.
