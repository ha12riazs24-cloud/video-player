import { SubtitleEntry, getCurrentSubtitle } from '../utils/srtParser';

function generateSubtitles(count: number): SubtitleEntry[] {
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

function benchmark() {
  const count = 2000;
  const entries = generateSubtitles(count);
  const iterations = 100000;

  console.log(`Benchmarking getCurrentSubtitle with ${count} entries over ${iterations} iterations...`);

  // Sequential access (most common case during playback)
  let lastIndex = -1;
  let start = performance.now();
  for (let i = 0; i < iterations; i++) {
    const time = (i % count) * 2 + 0.5;
    const result = getCurrentSubtitle(entries, time, 0, lastIndex);
    lastIndex = result.index;
  }
  let end = performance.now();
  console.log(`Sequential access (optimized): ${(end - start).toFixed(2)}ms (${((end - start) / iterations * 1000).toFixed(4)}μs per lookup)`);

  // Random access (seeking)
  start = performance.now();
  for (let i = 0; i < iterations; i++) {
    const time = Math.random() * count * 2;
    getCurrentSubtitle(entries, time);
  }
  end = performance.now();
  console.log(`Random access (optimized): ${(end - start).toFixed(2)}ms (${((end - start) / iterations * 1000).toFixed(4)}μs per lookup)`);
}

benchmark();
