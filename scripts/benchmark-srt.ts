
import { SubtitleEntry, getCurrentSubtitle } from '../utils/srtParser';

// Use a simplified version of the O(1) logic for benchmark
function getCurrentSubtitleWithHint(
  entries: SubtitleEntry[],
  currentTime: number,
  lastIdx: number,
  delay: number = 0
): { entry: SubtitleEntry | null; index: number } {
  const adjustedTime = currentTime - delay;

  if (lastIdx >= 0 && lastIdx < entries.length) {
    const current = entries[lastIdx];
    if (adjustedTime >= current.start && adjustedTime <= current.end) {
      return { entry: current, index: lastIdx };
    } else if (lastIdx + 1 < entries.length) {
      const next = entries[lastIdx + 1];
      if (adjustedTime >= next.start && adjustedTime <= next.end) {
        return { entry: next, index: lastIdx + 1 };
      }
    }
  }

  return getCurrentSubtitle(entries, currentTime, delay);
}

function generateSubtitles(count: number): SubtitleEntry[] {
  const subs: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    subs.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i}`,
    });
  }
  return subs;
}

const count = 5000;
const subs = generateSubtitles(count);
const iterations = 100000;

console.log(`Benchmarking binary search with ${count} entries and ${iterations} random iterations...`);
const startOpt = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 2;
  getCurrentSubtitle(subs, time);
}
const endOpt = Date.now();
console.log(`Total time: ${endOpt - startOpt}ms`);
console.log(`Average time per lookup: ${(endOpt - startOpt) / iterations}ms`);

console.log(`\nBenchmarking sequential O(1) path with ${count} entries and ${iterations} iterations...`);
const startSeq = Date.now();
let lastIdx = -1;
for (let i = 0; i < iterations; i++) {
  const time = (i * count * 2) / iterations;
  const result = getCurrentSubtitleWithHint(subs, time, lastIdx);
  lastIdx = result.index;
}
const endSeq = Date.now();
console.log(`Total time: ${endSeq - startSeq}ms`);
console.log(`Average time per lookup: ${(endSeq - startSeq) / iterations}ms`);
console.log(`Speedup (binary vs sequential): ${((endOpt - startOpt) / (endSeq - startSeq)).toFixed(2)}x`);
