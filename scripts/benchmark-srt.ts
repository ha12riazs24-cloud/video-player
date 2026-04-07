import { SubtitleEntry } from '../utils/srtParser';

// Optimized getCurrentSubtitle with binary search and sequential hint
function getCurrentSubtitleOptimized(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0,
  lastIndex: number = -1
): { entry: SubtitleEntry | null, index: number } {
  const adjustedTime = currentTime - delay;

  // 1. O(1) Fast-path: Check sequential next entry
  if (lastIndex >= 0 && lastIndex < entries.length) {
    const entry = entries[lastIndex];
    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return { entry, index: lastIndex };
    }
    // Check next entry as well (common case in playback)
    if (lastIndex + 1 < entries.length) {
      const nextEntry = entries[lastIndex + 1];
      if (adjustedTime >= nextEntry.start && adjustedTime <= nextEntry.end) {
        return { entry: nextEntry, index: lastIndex + 1 };
      }
    }
  }

  // 2. O(log n) Binary search fallback
  let low = 0;
  let high = entries.length - 1;

  while (low <= high) {
    const mid = (low + high) >>> 1;
    const entry = entries[mid];

    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return { entry, index: mid };
    } else if (adjustedTime < entry.start) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  return { entry: null, index: -1 };
}

// Current implementation
function getCurrentSubtitleLinear(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0
): SubtitleEntry | null {
  const adjustedTime = currentTime - delay;
  for (const entry of entries) {
    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return entry;
    }
  }
  return null;
}

function generateSubtitles(count: number): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    entries.push({
      id: i,
      start: i * 3,
      end: i * 3 + 2,
      text: `Subtitle ${i}`
    });
  }
  return entries;
}

const count = 5000;
const subs = generateSubtitles(count);
const iterations = 1000000;

console.log(`Benchmarking ${count} subtitles with ${iterations} lookups...`);

// Scenario 1: Random Access (Seeking)
console.log('\n--- Scenario: Random Access (Seeking) ---');
console.time('Linear');
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 3;
  getCurrentSubtitleLinear(subs, time);
}
console.timeEnd('Linear');

console.time('Optimized (Binary)');
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 3;
  getCurrentSubtitleOptimized(subs, time);
}
console.timeEnd('Optimized (Binary)');

// Scenario 2: Sequential Access (Playback)
console.log('\n--- Scenario: Sequential Access (Playback) ---');
console.time('Linear');
let playbackTime1 = 0;
for (let i = 0; i < iterations; i++) {
  playbackTime1 += 0.1;
  if (playbackTime1 > count * 3) playbackTime1 = 0;
  getCurrentSubtitleLinear(subs, playbackTime1);
}
console.timeEnd('Linear');

console.time('Optimized (Sequential)');
let playbackTime2 = 0;
let lastIdx = -1;
for (let i = 0; i < iterations; i++) {
  playbackTime2 += 0.1;
  if (playbackTime2 > count * 3) playbackTime2 = 0;
  const result = getCurrentSubtitleOptimized(subs, playbackTime2, 0, lastIdx);
  lastIdx = result.index;
}
console.timeEnd('Optimized (Sequential)');
