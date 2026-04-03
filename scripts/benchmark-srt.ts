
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

const SUBTITLE_COUNT = 2000;
const ITERATIONS = 10000;
const subtitles = generateSubtitles(SUBTITLE_COUNT);

console.log(`Benchmarking with ${SUBTITLE_COUNT} subtitles and ${ITERATIONS} iterations...`);

// Test 1: Random access (Binary Search)
console.time('Random Access (Binary)');
for (let i = 0; i < ITERATIONS; i++) {
  const randomTime = Math.random() * SUBTITLE_COUNT * 2;
  getCurrentSubtitle(subtitles, randomTime, 0);
}
console.timeEnd('Random Access (Binary)');

// Test 2: Sequential access (with Index Hinting simulation)
console.time('Sequential Access (Index Hinting)');
let lastIdx = -1;
for (let i = 0; i < ITERATIONS; i++) {
  const sequentialTime = (i % SUBTITLE_COUNT) * 2 + 0.5;

  // Simulation of index hinting logic
  const adjTime = sequentialTime;
  let foundSub = null;
  let foundIdx = -1;

  if (lastIdx >= 0 && lastIdx < subtitles.length) {
    const s = subtitles[lastIdx];
    if (adjTime >= s.start && adjTime <= s.end) {
      foundSub = s;
      foundIdx = lastIdx;
    } else if (lastIdx + 1 < subtitles.length) {
      const next = subtitles[lastIdx + 1];
      if (adjTime >= next.start && adjTime <= next.end) {
        foundSub = next;
        foundIdx = lastIdx + 1;
      }
    }
  }

  if (!foundSub) {
    const result = getCurrentSubtitle(subtitles, sequentialTime, 0);
    foundSub = result.entry;
    foundIdx = result.index;
  }
  lastIdx = foundIdx;
}
console.timeEnd('Sequential Access (Index Hinting)');
