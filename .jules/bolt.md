## 2025-05-22 - Subtitle Lookup Optimization
**Learning:** High-frequency events (like `timeUpdate` in video players) are critical paths where (n)$ algorithms quickly degrade performance as data sets (like subtitle files) grow. State updates in these events should be guarded to avoid redundant React re-renders.
**Action:** Use binary search with sequential hints for time-based lookups and use refs to track the last state value to prevent unnecessary `setState` calls.
