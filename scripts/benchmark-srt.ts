
import { SubtitleEntry, getCurrentSubtitle } from '../utils/srtParser';

function generateSubtitles(count: number): SubtitleEntry[] {
  const subs: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    subs.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i}`
    });
  }
  return subs;
}

const count = 2000;
const subs = generateSubtitles(count);
const iterations = 100000;

console.log(`Benchmarking getCurrentSubtitle with ${count} subtitles and ${iterations} iterations...`);

// Current (optimized) implementation
console.log('\n--- Optimized implementation (Binary Search + Hint) ---');

// Sequential access (common case during playback)
let lastIndex = -1;
let start = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = (i % count) * 2 + 0.5;
  const { index } = getCurrentSubtitle(subs, time, 0, lastIndex);
  lastIndex = index;
}
let end = Date.now();
console.log(`Sequential access: ${end - start}ms`);

// Random access (common case during seeking)
start = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 2;
  getCurrentSubtitle(subs, time, 0, -1);
}
end = Date.now();
console.log(`Random access: ${end - start}ms`);

// Old (linear) implementation for comparison
function linearSearch(entries: SubtitleEntry[], currentTime: number): SubtitleEntry | null {
  for (const entry of entries) {
    if (currentTime >= entry.start && currentTime <= entry.end) {
      return entry;
    }
  }
  return null;
}

console.log('\n--- Old implementation (Linear Search) ---');

start = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = (i % count) * 2 + 0.5;
  linearSearch(subs, time);
}
end = Date.now();
console.log(`Sequential access: ${end - start}ms`);

start = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 2;
  linearSearch(subs, time);
}
end = Date.now();
console.log(`Random access: ${end - start}ms`);
