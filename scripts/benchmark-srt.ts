
import { SubtitleEntry, getCurrentSubtitleAndIndex } from '../utils/srtParser';

function generateSubtitles(count: number): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    entries.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1,
      text: `Subtitle ${i}`,
    });
  }
  return entries;
}

const count = 10000;
const entries = generateSubtitles(count);
const iterations = 100000;

console.log(`Benchmarking getCurrentSubtitleAndIndex (Random Seek) with ${count} entries and ${iterations} iterations...`);

const startRandom = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * count * 2;
  getCurrentSubtitleAndIndex(entries, time);
}
const endRandom = Date.now();

console.log(`Random Seek Total time: ${endRandom - startRandom}ms`);
console.log(`Random Seek Average time: ${(endRandom - startRandom) / iterations}ms`);

console.log(`\nBenchmarking getCurrentSubtitleAndIndex (Sequential Playback) with ${count} entries and ${iterations} iterations...`);

const startSequential = Date.now();
let lastIdx = -1;
for (let i = 0; i < iterations; i++) {
  // Simulate time moving forward by 0.1s each iteration
  const time = (i * 0.1) % (count * 2);
  const result = getCurrentSubtitleAndIndex(entries, time, 0, lastIdx);
  lastIdx = result.index;
}
const endSequential = Date.now();

console.log(`Sequential Playback Total time: ${endSequential - startSequential}ms`);
console.log(`Sequential Playback Average time: ${(endSequential - startSequential) / iterations}ms`);
