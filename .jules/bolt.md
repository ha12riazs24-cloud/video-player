## 2026-03-14 - Global Context High-Frequency Rerenders
**Learning:** The `PlayerContext` provides high-frequency updates (e.g., `currentTime` from video playback), which causes all consumer components to re-render on every tick. While memoizing context functions and values helps, consumers using the high-frequency parts of the state still re-render.
**Action:** Always memoize context providers that host frequently updating state. For further optimization, consider splitting context into separate providers for 'actions' and 'state', or for high-frequency vs. low-frequency state.
