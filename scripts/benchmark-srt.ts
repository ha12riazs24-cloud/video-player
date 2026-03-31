import { parseSRT, getCurrentSubtitle, SubtitleEntry } from '../utils/srtParser';

function generateSubtitles(count: number): SubtitleEntry[] {
  const subs: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    subs.push({
      id: i + 1,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i + 1}`
    });
  }
  return subs;
}

const count = 2000;
const subs = generateSubtitles(count);
const iterations = 50000;

console.log(`Benchmarking ${count} subtitles over ${iterations} iterations...`);

// Linear Search (simulated by passing -1 as lastIndex and no binary search if we reverted)
// But since I already replaced it, I'll compare Binary Search vs Linear Search by implementing linear here for comparison.

function linearSearch(entries: SubtitleEntry[], time: number): SubtitleEntry | null {
  for (const entry of entries) {
    if (time >= entry.start && time <= entry.end) return entry;
  }
  return null;
}

const startLinear = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 2;
  linearSearch(subs, time);
}
const endLinear = Date.now();
console.log(`Old Linear Search (Random Access): ${endLinear - startLinear}ms`);

const startBinary = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 2;
  getCurrentSubtitle(subs, time, 0, -1);
}
const endBinary = Date.now();
console.log(`New Binary Search (Random Access): ${endBinary - startBinary}ms`);

const startSequentialLinear = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = (i / iterations) * count * 2;
  linearSearch(subs, time);
}
const endSequentialLinear = Date.now();
console.log(`Old Linear Search (Sequential): ${endSequentialLinear - startSequentialLinear}ms`);

let lastIdx = -1;
const startSequentialOptimized = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = (i / iterations) * count * 2;
  const { index } = getCurrentSubtitle(subs, time, 0, lastIdx);
  lastIdx = index;
}
const endSequentialOptimized = Date.now();
console.log(`New Optimized Search (Sequential O(1)): ${endSequentialOptimized - startSequentialOptimized}ms`);
