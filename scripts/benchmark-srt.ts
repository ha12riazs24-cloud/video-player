import { SubtitleEntry, getCurrentSubtitle, getCurrentSubtitleWithIndex } from '../utils/srtParser';

function generateMockSubtitles(count: number): SubtitleEntry[] {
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

/**
 * Old linear search implementation for comparison
 */
function linearSearch(entries: SubtitleEntry[], currentTime: number, delay: number = 0): SubtitleEntry | null {
    const adjustedTime = currentTime - delay;
    for (const entry of entries) {
      if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
        return entry;
      }
    }
    return null;
}

function benchmark() {
  const counts = [100, 1000, 10000];
  const iterations = 100000;

  console.log(`Running benchmark with ${iterations} iterations per test...\n`);

  for (const count of counts) {
    const entries = generateMockSubtitles(count);
    const lastTime = count * 2;
    const midTime = count;

    console.log(`--- Dataset: ${count} subtitles ---`);

    // 1. Worst case for linear search (seeking to the end)
    let start = performance.now();
    for (let i = 0; i < iterations; i++) {
        linearSearch(entries, lastTime - 0.5);
    }
    let end = performance.now();
    const linearTime = end - start;
    console.log(`Linear Search (Worst Case): ${(linearTime).toFixed(2)}ms total (${(linearTime / iterations).toFixed(6)}ms avg)`);

    // 2. Binary search (Random seek / First lookup)
    start = performance.now();
    for (let i = 0; i < iterations; i++) {
        getCurrentSubtitleWithIndex(entries, lastTime - 0.5, 0, -1);
    }
    end = performance.now();
    const binaryTime = end - start;
    console.log(`Binary Search (Worst Case): ${(binaryTime).toFixed(2)}ms total (${(binaryTime / iterations).toFixed(6)}ms avg)`);
    console.log(`Speedup (Binary vs Linear): ${(linearTime / binaryTime).toFixed(1)}x`);

    // 3. Fast-path (Sequential playback)
    start = performance.now();
    let currentIndex = 0;
    for (let i = 0; i < iterations; i++) {
        const { index } = getCurrentSubtitleWithIndex(entries, currentIndex * 2 + 0.5, 0, currentIndex);
        currentIndex = index;
        if (currentIndex === -1 || currentIndex >= count - 1) currentIndex = 0;
    }
    end = performance.now();
    const fastPathTime = end - start;
    console.log(`Fast-path Hint (Sequential): ${(fastPathTime).toFixed(2)}ms total (${(fastPathTime / iterations).toFixed(6)}ms avg)`);
    console.log(`Speedup (Fast-path vs Linear): ${(linearTime / fastPathTime).toFixed(1)}x`);
    console.log('');
  }
}

benchmark();
