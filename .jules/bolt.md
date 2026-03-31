## 2025-05-15 - [Subtitle Lookup Optimization]
**Learning:** High-frequency events like `timeUpdate` (which can fire 30+ times per second) must avoid O(n) operations. For subtitle lookups, even with ~2,000 entries, a linear search adds unnecessary CPU overhead.
**Action:** Always prioritize O(1) hints or O(log n) searches for data retrieval within playback loops. Maintain an index hint (`lastIndex`) to allow O(1) checks for sequential playback.
