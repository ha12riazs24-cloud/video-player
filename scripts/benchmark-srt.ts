import { SubtitleEntry, getCurrentSubtitleWithIndex } from '../utils/srtParser';

function generateMockSubtitles(count: number): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    entries.push({
      id: i + 1,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i + 1}`,
    });
  }
  return entries;
}

const subtitleCount = 5000;
const subs = generateMockSubtitles(subtitleCount);
const iterations = 1000000;

console.log(`Benchmarking with ${subtitleCount} subtitles and ${iterations} iterations...`);

// 1. Worst case (Random Access - simulates seeking)
console.log('\n--- Worst Case (Random Access) ---');
const randomTimes = Array.from({ length: 1000 }, () => Math.random() * subtitleCount * 2);

const startBinary = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = randomTimes[i % 1000];
  getCurrentSubtitleWithIndex(subs, time, 0, -1);
}
const endBinary = Date.now();
console.log(`Binary Search: ${endBinary - startBinary}ms`);

// 2. Best case (Sequential - simulates playback)
console.log('\n--- Best Case (Sequential Playback) ---');
const startSequential = Date.now();
let lastIdx = -1;
for (let i = 0; i < iterations; i++) {
  const time = (i / iterations) * subtitleCount * 2;
  const { index } = getCurrentSubtitleWithIndex(subs, time, 0, lastIdx);
  lastIdx = index;
}
const endSequential = Date.now();
console.log(`Binary Search + Hint: ${endSequential - startSequential}ms`);

const sequentialSpeedup = (endBinary - startBinary) / (endSequential - startSequential);
console.log(`Sequential Hint Speedup over Binary Search: ${sequentialSpeedup.toFixed(2)}x`);

// Validation
console.log('\n--- Validation ---');
const testTime = 500.5;
const result = getCurrentSubtitleWithIndex(subs, testTime, 0, -1);
console.log(`Searching for time ${testTime}s...`);
console.log(`Found: "${result.entry?.text}" at index ${result.index}`);
if (result.entry && testTime >= result.entry.start && testTime <= result.entry.end) {
    console.log('✅ Correctness verified.');
} else {
    console.log('❌ Correctness failed.');
    process.exit(1);
}
