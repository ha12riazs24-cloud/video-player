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

const SUBTITLE_COUNT = 5000;
const LOOKUP_COUNT = 100000;

console.log(`Generating ${SUBTITLE_COUNT} subtitles...`);
const subtitles = generateSubtitles(SUBTITLE_COUNT);

console.log(`Running ${LOOKUP_COUNT} lookups (Optimized Implementation)...`);
const start = process.hrtime.bigint();

let foundCount = 0;
let lastIndex = -1;
for (let i = 0; i < LOOKUP_COUNT; i++) {
  // Simulate playback by looking up times roughly in order, but with some jumps
  // This simulates sequential playback which is the 99% use case
  const time = (i * 0.1) % (SUBTITLE_COUNT * 2);
  const { entry, index } = getCurrentSubtitle(subtitles, time, 0, lastIndex);
  lastIndex = index;
  if (entry) foundCount++;
}

const end = process.hrtime.bigint();
const durationMs = Number(end - start) / 1_000_000;

console.log(`Found: ${foundCount}/${LOOKUP_COUNT}`);
console.log(`Duration: ${durationMs.toFixed(2)}ms`);
console.log(`Average: ${(durationMs / LOOKUP_COUNT).toFixed(4)}ms per lookup`);

console.log('\nRunning Random Access Benchmark (Seek Simulation)...');
const startRandom = process.hrtime.bigint();
foundCount = 0;
lastIndex = -1;
for (let i = 0; i < LOOKUP_COUNT; i++) {
  const time = Math.random() * (SUBTITLE_COUNT * 2);
  const { entry, index } = getCurrentSubtitle(subtitles, time, 0, lastIndex);
  lastIndex = index;
  if (entry) foundCount++;
}
const endRandom = process.hrtime.bigint();
const durationRandomMs = Number(endRandom - startRandom) / 1_000_000;
console.log(`Found: ${foundCount}/${LOOKUP_COUNT}`);
console.log(`Duration: ${durationRandomMs.toFixed(2)}ms`);
console.log(`Average: ${(durationRandomMs / LOOKUP_COUNT).toFixed(4)}ms per lookup`);
