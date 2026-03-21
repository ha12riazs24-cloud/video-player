import { parseSRT, getCurrentSubtitleAndIndex, SubtitleEntry } from '../utils/srtParser';

const mockSRT = (count: number) => {
  let srt = '';
  for (let i = 0; i < count; i++) {
    const start = i * 2;
    const end = start + 1.5;
    const format = (t: number) => {
      const h = Math.floor(t / 3600).toString().padStart(2, '0');
      const m = Math.floor((t % 3600) / 60).toString().padStart(2, '0');
      const s = (t % 60).toFixed(3).replace('.', ',');
      const [secs, ms] = s.split(',');
      return `${h}:${m}:${secs.padStart(2, '0')},${(ms || '0').padEnd(3, '0')}`;
    };
    srt += `${i + 1}\n${format(start)} --> ${format(end)}\nSubtitle ${i + 1}\n\n`;
  }
  return srt;
};

const entries = parseSRT(mockSRT(5000));
const iterations = 100000;

console.log(`Benchmarking with ${entries.length} entries and ${iterations} iterations...`);

// Benchmark Binary Search (Random Access)
let start = Date.now();
for (let i = 0; i < iterations; i++) {
  const time = Math.random() * 10000;
  getCurrentSubtitleAndIndex(entries, time);
}
let end = Date.now();
console.log(`Binary Search (Random): ${end - start}ms`);

// Benchmark Sequential Search (Fast-path)
start = Date.now();
let lastIdx = -1;
for (let i = 0; i < iterations; i++) {
    const time = (i / iterations) * 10000;
    const { index } = getCurrentSubtitleAndIndex(entries, time, 0, lastIdx);
    lastIdx = index;
}
end = Date.now();
console.log(`Sequential (Fast-path): ${end - start}ms`);

// Basic Correctness Check
console.log('Running basic correctness check...');
const testTimes = [0, 0.5, 1.4, 2, 2.5, 3.4, 100, 101, 9999];
for (const t of testTimes) {
    const { entry, index } = getCurrentSubtitleAndIndex(entries, t);
    if (entry) {
        if (t >= entry.start && t <= entry.end) {
            // console.log(`OK: ${t} is in [${entry.start}, ${entry.end}] at index ${index}`);
        } else {
            console.error(`FAIL: ${t} is NOT in [${entry.start}, ${entry.end}] at index ${index}`);
            process.exit(1);
        }
    } else {
        // Check if it SHOULD have found something
        const manual = entries.find(e => t >= e.start && t <= e.end);
        if (manual) {
            console.error(`FAIL: ${t} should have found entry at index ${entries.indexOf(manual)}`);
            process.exit(1);
        }
    }
}
console.log('Correctness check passed!');
