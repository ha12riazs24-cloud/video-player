import { SubtitleEntry, getCurrentSubtitleAndIndex } from '../utils/srtParser';

/**
 * Old linear search implementation for comparison
 */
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

function benchmark() {
  const entryCount = 5000;
  const iterations = 10000;
  const entries: SubtitleEntry[] = [];

  // Generate 5000 subtitle entries
  for (let i = 0; i < entryCount; i++) {
    entries.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i}`,
    });
  }

  console.log(`Benchmarking with ${entryCount} subtitle entries and ${iterations} lookups...\n`);

  // --- Test Linear Search (Random Seeks) ---
  const startLinear = performance.now();
  for (let i = 0; i < iterations; i++) {
    const randomTime = Math.random() * entryCount * 2;
    getCurrentSubtitleLinear(entries, randomTime);
  }
  const endLinear = performance.now();
  const linearTime = endLinear - startLinear;
  console.log(`Linear Search (Random Seeks): ${linearTime.toFixed(2)}ms`);

  // --- Test Binary Search (Random Seeks) ---
  const startBinary = performance.now();
  for (let i = 0; i < iterations; i++) {
    const randomTime = Math.random() * entryCount * 2;
    getCurrentSubtitleAndIndex(entries, randomTime);
  }
  const endBinary = performance.now();
  const binaryTime = endBinary - startBinary;
  console.log(`Binary Search (Random Seeks): ${binaryTime.toFixed(2)}ms`);
  console.log(`Improvement (Random): ${(linearTime / binaryTime).toFixed(1)}x faster`);

  // --- Test Sequential Access (Normal Playback) ---
  // Simulation of normal playback: time increases slightly each iteration
  let lastIndex = -1;
  const startSequential = performance.now();
  for (let i = 0; i < iterations; i++) {
    const sequentialTime = (i / iterations) * entryCount * 2;
    const result = getCurrentSubtitleAndIndex(entries, sequentialTime, 0, lastIndex);
    lastIndex = result.index;
  }
  const endSequential = performance.now();
  const sequentialTime = endSequential - startSequential;
  console.log(`\nOptimized Sequential Access (Fast-path): ${sequentialTime.toFixed(2)}ms`);
  console.log(`Improvement (Sequential vs Linear): ${(linearTime / sequentialTime).toFixed(1)}x faster`);
}

benchmark();
