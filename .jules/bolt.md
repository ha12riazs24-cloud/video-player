## 2025-05-15 - [Subtitle Lookup Optimization]
**Learning:** In video playback, `timeUpdate` events occur at a high frequency. Using linear search (O(n)) for subtitles in these events scales poorly as SRT files grow (e.g., >30ms for 10k entries). Furthermore, triggering `setState` on every time update even when the subtitle text hasn't changed causes unnecessary React re-renders and potential UI stutter.

**Action:** Always use index-hinting (O(1) fast-path) for sequential data lookups in high-frequency event listeners. Pair this with a `useRef` to track the last known state and guard `setState` calls to prevent redundant renders. Combine with binary search (O(log n)) for efficient seeking.
