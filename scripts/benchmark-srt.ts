
import { SubtitleEntry, getCurrentSubtitleWithIndex, parseSRT } from '../utils/srtParser';

// Mock some subtitle data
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

function legacyLinearSearch(entries: SubtitleEntry[], currentTime: number, delay: number = 0): SubtitleEntry | null {
  const adjustedTime = currentTime - delay;
  for (const entry of entries) {
    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return entry;
    }
  }
  return null;
}

const counts = [100, 1000, 5000, 10000];
const iterations = 50000;

console.log(`--- Subtitle Lookup Benchmark (${iterations} iterations) ---`);

for (const count of counts) {
  const entries = generateMockSubtitles(count);

  // Linear Benchmark
  const startLinear = performance.now();
  for (let i = 0; i < iterations; i++) {
    const searchTime = Math.random() * count * 2;
    legacyLinearSearch(entries, searchTime);
  }
  const endLinear = performance.now();
  const avgLinear = (endLinear - startLinear) / iterations;

  // Optimized Benchmark (Random Seek - Binary Search)
  const startOptRandom = performance.now();
  for (let i = 0; i < iterations; i++) {
    const searchTime = Math.random() * count * 2;
    getCurrentSubtitleWithIndex(entries, searchTime);
  }
  const endOptRandom = performance.now();
  const avgOptRandom = (endOptRandom - startOptRandom) / iterations;

  // Optimized Benchmark (Sequential - Fast Path)
  const startOptSeq = performance.now();
  let lastIndex = -1;
  for (let i = 0; i < iterations; i++) {
    const searchTime = (i * 0.1) % (count * 2);
    const result = getCurrentSubtitleWithIndex(entries, searchTime, 0, lastIndex);
    lastIndex = result.index;
  }
  const endOptSeq = performance.now();
  const avgOptSeq = (endOptSeq - startOptSeq) / iterations;

  console.log(`\nEntries: ${count}`);
  console.log(`  Linear:     ${avgLinear.toFixed(6)}ms`);
  console.log(`  Binary:     ${avgOptRandom.toFixed(6)}ms (Speedup: ${(avgLinear/avgOptRandom).toFixed(1)}x)`);
  console.log(`  Fast Path:  ${avgOptSeq.toFixed(6)}ms (Speedup: ${(avgLinear/avgOptSeq).toFixed(1)}x)`);
}
