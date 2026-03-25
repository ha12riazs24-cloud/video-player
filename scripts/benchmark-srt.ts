import { findSubtitleIndex, SubtitleEntry } from '../utils/srtParser';

function legacyGetCurrentSubtitle(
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

function generateMockSubtitles(count: number): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    entries.push({
      id: i + 1,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle text ${i + 1}`,
    });
  }
  return entries;
}

const COUNT = 10000;
const entries = generateMockSubtitles(COUNT);

console.log(`Benchmarking with ${COUNT} entries (1000 operations)...`);

// 1. Random Access (Worst case for O(n))
console.log('\n--- Random Access (Last Entry) ---');
console.time('Legacy (O(n))');
for (let i = 0; i < 1000; i++) {
  legacyGetCurrentSubtitle(entries, (COUNT - 1) * 2 + 0.5);
}
console.timeEnd('Legacy (O(n))');

console.time('Optimized (O(log n))');
for (let i = 0; i < 1000; i++) {
  findSubtitleIndex(entries, (COUNT - 1) * 2 + 0.5);
}
console.timeEnd('Optimized (O(log n))');

// 2. Sequential Playback
console.log('\n--- Sequential Playback ---');
console.time('Legacy (O(n))');
let ct1 = 0;
for (let i = 0; i < 1000; i++) {
  legacyGetCurrentSubtitle(entries, ct1);
  ct1 += 0.1;
}
console.timeEnd('Legacy (O(n))');

console.time('Optimized (O(1) hint)');
let ct2 = 0;
let lastIdx = -1;
for (let i = 0; i < 1000; i++) {
  lastIdx = findSubtitleIndex(entries, ct2, 0, lastIdx);
  ct2 += 0.1;
}
console.timeEnd('Optimized (O(1) hint)');

// 3. Random Seeks
console.log('\n--- Random Seeks ---');
console.time('Legacy (O(n))');
for (let i = 0; i < 1000; i++) {
  const randomTime = Math.random() * COUNT * 2;
  legacyGetCurrentSubtitle(entries, randomTime);
}
console.timeEnd('Legacy (O(n))');

console.time('Optimized (O(log n))');
for (let i = 0; i < 1000; i++) {
  const randomTime = Math.random() * COUNT * 2;
  findSubtitleIndex(entries, randomTime);
}
console.timeEnd('Optimized (O(log n))');
