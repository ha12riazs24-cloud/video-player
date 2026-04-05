
import { SubtitleEntry, getCurrentSubtitleWithIndex } from '../utils/srtParser';

function generateSubtitles(count: number): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    entries.push({
      id: i + 1,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle entry ${i + 1}`,
    });
  }
  return entries;
}

const COUNT = 5000;
const subs = generateSubtitles(COUNT);
const iterations = 10000;

console.log(`Benchmarking with ${COUNT} subtitles and ${iterations} iterations...`);

// Test 1: Random access (Binary Search)
let start = performance.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * COUNT * 2;
  getCurrentSubtitleWithIndex(subs, time);
}
let end = performance.now();
console.log(`Random access (Binary Search): ${(end - start).toFixed(4)}ms total, ${(end - start) / iterations}ms per lookup`);

// Test 2: Sequential access (O(1) index-based)
start = performance.now();
let lastIdx = -1;
for (let i = 0; i < iterations; i++) {
  const time = (i / iterations) * COUNT * 2;
  const { index } = getCurrentSubtitleWithIndex(subs, time, 0, lastIdx);
  lastIdx = index;
}
end = performance.now();
console.log(`Sequential access (O(1) index-based): ${(end - start).toFixed(4)}ms total, ${(end - start) / iterations}ms per lookup`);

// Test 3: Worst case (Last entry, Binary Search)
start = performance.now();
for (let i = 0; i < iterations; i++) {
  getCurrentSubtitleWithIndex(subs, COUNT * 2 - 0.5);
}
end = performance.now();
console.log(`Worst case (Last entry, Binary Search): ${(end - start).toFixed(4)}ms total, ${(end - start) / iterations}ms per lookup`);
