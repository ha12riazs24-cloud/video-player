
import { SubtitleEntry, getCurrentSubtitle } from '../utils/srtParser';

function benchmark() {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < 5000; i++) {
    entries.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i}`
    });
  }

  const iterations = 100000;

  // Benchmark Jump/Seek (Binary Search)
  let startTime = Date.now();
  for (let i = 0; i < iterations; i++) {
    const time = Math.random() * 10000;
    getCurrentSubtitle(entries, time);
  }
  let duration = Date.now() - startTime;
  console.log(`Duration for ${iterations} random jump lookups (O(log n)): ${duration}ms`);

  // Benchmark Sequential (Fast Path)
  startTime = Date.now();
  let lastIndex = -1;
  for (let i = 0; i < iterations; i++) {
    const time = (i / iterations) * 10000;
    const { index } = getCurrentSubtitle(entries, time, 0, lastIndex);
    lastIndex = index;
  }
  duration = Date.now() - startTime;
  console.log(`Duration for ${iterations} sequential lookups (O(1)): ${duration}ms`);
}

benchmark();
