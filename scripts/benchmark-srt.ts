import { getCurrentSubtitle, getCurrentSubtitleWithIndex, SubtitleEntry } from '../utils/srtParser';

const COUNT = 10000;
const mockSubtitles: SubtitleEntry[] = Array.from({ length: COUNT }, (_, i) => ({
  id: i + 1,
  start: i * 2,
  end: i * 2 + 1,
  text: `Subtitle ${i}`,
}));

function benchmark(label: string, iterations: number, fn: () => void) {
  const start = performance.now();
  for (let i = 0; i < iterations; i++) fn();
  const end = performance.now();
  console.log(`${label}: ${(end - start).toFixed(4)}ms`);
}

console.log(`Benchmarking ${COUNT} subtitles...`);

console.log('\n--- Random Access (10,000 lookups, random element) ---');
benchmark('Linear Search', 1, () => {
    for (let i = 0; i < 10000; i++) {
        const t = Math.random() * COUNT * 2;
        getCurrentSubtitle(mockSubtitles, t);
    }
});

benchmark('Binary Search', 1, () => {
    for (let i = 0; i < 10000; i++) {
        const t = Math.random() * COUNT * 2;
        getCurrentSubtitleWithIndex(mockSubtitles, t);
    }
});
