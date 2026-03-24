
import { SubtitleEntry, findSubtitleIndex } from '../utils/srtParser';

function generateSubtitles(count: number): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    entries.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i}`,
    });
  }
  return entries;
}

// Old linear search implementation for comparison
function oldGetCurrentSubtitle(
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

const COUNT = 10000;
const subs = generateSubtitles(COUNT);
const iterations = 100000;

console.log(`Benchmarking with ${COUNT} entries and ${iterations} iterations...`);

const testTimes = [COUNT, COUNT * 2 - 1, COUNT * 2 + 10];

// 1. Linear Search (Old)
const startLinear = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = testTimes[i % testTimes.length];
  oldGetCurrentSubtitle(subs, time);
}
const endLinear = Date.now();
console.log(`Linear Search (Old) took: ${endLinear - startLinear}ms`);

// 2. Binary Search (New - no hint)
const startBinary = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = testTimes[i % testTimes.length];
  findSubtitleIndex(subs, time, 0, -1);
}
const endBinary = Date.now();
console.log(`Binary Search (New) took: ${endBinary - startBinary}ms`);

// 3. Sequential Search (New - with hint)
// Simulate normal playback where time increases slightly
const startSequential = Date.now();
let lastIdx = -1;
for (let i = 0; i < iterations; i++) {
  const time = (i * 0.25) % (COUNT * 2);
  lastIdx = findSubtitleIndex(subs, time, 0, lastIdx);
}
const endSequential = Date.now();
console.log(`Sequential Search (New) took: ${endSequential - startSequential}ms`);

const speedupBinary = ((endLinear - startLinear) / (endBinary - startBinary)).toFixed(2);
const speedupSequential = ((endLinear - startLinear) / (endSequential - startSequential)).toFixed(2);

console.log(`\nResults:`);
console.log(`- Binary Search speedup: ${speedupBinary}x`);
console.log(`- Sequential Search speedup: ${speedupSequential}x`);
