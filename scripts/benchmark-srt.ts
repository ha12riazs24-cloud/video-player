import { getCurrentSubtitle, getCurrentSubtitleAndIndex, SubtitleEntry } from '../utils/srtParser';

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

const entryCount = 5000;
const entries = generateSubtitles(entryCount);
const lookupCount = 10000;

console.log(`Benchmarking getCurrentSubtitle (BACKWARD COMPATIBLE) with ${entryCount} entries and ${lookupCount} lookups...`);

const startTimeOld = performance.now();
for (let i = 0; i < lookupCount; i++) {
  const time = Math.random() * entryCount * 2;
  getCurrentSubtitle(entries, time);
}
const endTimeOld = performance.now();

console.log(`Total random time (O(log n)): ${(endTimeOld - startTimeOld).toFixed(2)}ms`);
console.log(`Average random time per lookup: ${((endTimeOld - startTimeOld) / lookupCount * 1000).toFixed(4)}µs`);

console.log(`\nBenchmarking getCurrentSubtitleAndIndex (OPTIMIZED) with ${entryCount} entries and ${lookupCount} lookups...`);

// 1. Random lookups (O(log n) expected)
const startTime = performance.now();
for (let i = 0; i < lookupCount; i++) {
  const time = Math.random() * entryCount * 2;
  getCurrentSubtitleAndIndex(entries, time);
}
const endTime = performance.now();

console.log(`Total random time: ${(endTime - startTime).toFixed(2)}ms`);
console.log(`Average random time per lookup: ${((endTime - startTime) / lookupCount * 1000).toFixed(4)}µs`);

// 2. Sequential lookups (O(1) expected with index tracking)
console.log(`Benchmarking sequential lookups (with index tracking)...`);
let lastIndex = -1;
const startSeqTime = performance.now();
for (let i = 0; i < lookupCount; i++) {
  const time = (i / lookupCount) * entryCount * 2;
  const result = getCurrentSubtitleAndIndex(entries, time, 0, lastIndex);
  lastIndex = result.index;
}
const endSeqTime = performance.now();
console.log(`Total sequential time: ${(endSeqTime - startSeqTime).toFixed(2)}ms`);
console.log(`Average sequential time per lookup: ${((endSeqTime - startSeqTime) / lookupCount * 1000).toFixed(4)}µs`);
