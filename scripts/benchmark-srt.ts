
import { SubtitleEntry, getCurrentSubtitle } from '../utils/srtParser';

// Generate 2000 mock subtitles
function generateMockSubtitles(count: number): SubtitleEntry[] {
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

const entries = generateMockSubtitles(2000);
const lastTime = entries[entries.length - 1].end;

function benchmark(name: string, fn: () => void) {
  const start = performance.now();
  for (let i = 0; i < 10000; i++) {
    fn();
  }
  const end = performance.now();
  console.log(`${name}: ${(end - start).toFixed(2)}ms`);
}

console.log(`Benchmarking with ${entries.length} subtitles (10,000 lookups)...`);

// Sequential access (common during playback)
benchmark('Sequential Access (O(1) fast-path)', () => {
  let lastIndex = -1;
  for (let i = 0; i < 100; i++) {
    const time = (i / 100) * lastTime;
    const { index } = getCurrentSubtitle(entries, time, 0, lastIndex);
    lastIndex = index;
  }
});

// Random access (common during seeking)
benchmark('Random Access (O(log n) binary search)', () => {
  for (let i = 0; i < 100; i++) {
    const time = Math.random() * lastTime;
    getCurrentSubtitle(entries, time);
  }
});
