import { SubtitleEntry } from '../utils/srtParser';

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

function getCurrentSubtitleBinary(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0
): SubtitleEntry | null {
  const adjustedTime = currentTime - delay;
  let low = 0;
  let high = entries.length - 1;

  while (low <= high) {
    const mid = (low + high) >>> 1;
    const entry = entries[mid];

    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return entry;
    } else if (adjustedTime < entry.start) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  return null;
}

function benchmark() {
  const numEntries = 5000;
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < numEntries; i++) {
    entries.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle text for index ${i}`,
    });
  }

  const iterations = 100000;
  const testTimes = Array.from({ length: 100 }, () => Math.random() * numEntries * 2);

  console.log(`Benchmarking with ${numEntries} subtitle entries and ${iterations} lookups...`);

  // Linear Search
  const startLinear = performance.now();
  for (let i = 0; i < iterations; i++) {
    const time = testTimes[i % testTimes.length];
    getCurrentSubtitleLinear(entries, time);
  }
  const endLinear = performance.now();
  console.log(`Linear Search: ${(endLinear - startLinear).toFixed(4)}ms`);

  // Binary Search
  const startBinary = performance.now();
  for (let i = 0; i < iterations; i++) {
    const time = testTimes[i % testTimes.length];
    getCurrentSubtitleBinary(entries, time);
  }
  const endBinary = performance.now();
  console.log(`Binary Search: ${(endBinary - startBinary).toFixed(4)}ms`);

  const speedup = (endLinear - startLinear) / (endBinary - startBinary);
  console.log(`Speedup: ${speedup.toFixed(2)}x`);
}

benchmark();
