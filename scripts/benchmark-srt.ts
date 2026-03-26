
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
    const mid = Math.floor((low + high) / 2);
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

const entries: SubtitleEntry[] = [];
for (let i = 0; i < 10000; i++) {
  entries.push({
    id: i,
    start: i * 2,
    end: i * 2 + 1,
    text: `Subtitle ${i}`
  });
}

const iterations = 100000;
const targetTime = 19999.5; // Near the end

console.log(`Benchmarking with ${entries.length} entries and ${iterations} iterations...`);

let start = Date.now();
for (let i = 0; i < iterations; i++) {
  getCurrentSubtitleLinear(entries, targetTime);
}
let end = Date.now();
console.log(`Linear search: ${end - start}ms`);

start = Date.now();
for (let i = 0; i < iterations; i++) {
  getCurrentSubtitleBinary(entries, targetTime);
}
end = Date.now();
console.log(`Binary search: ${end - start}ms`);

// Sequential access simulation
console.log('\nBenchmarking sequential access (simulating video playback)...');
start = Date.now();
for (let i = 0; i < entries.length; i++) {
    getCurrentSubtitleLinear(entries, i * 2 + 0.5);
}
end = Date.now();
console.log(`Linear sequential: ${end - start}ms`);

start = Date.now();
for (let i = 0; i < entries.length; i++) {
    getCurrentSubtitleBinary(entries, i * 2 + 0.5);
}
end = Date.now();
console.log(`Binary sequential: ${end - start}ms`);
