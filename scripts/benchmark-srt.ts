import { SubtitleEntry, getCurrentSubtitle } from '../utils/srtParser';

function generateSubtitles(count: number): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  for (let i = 0; i < count; i++) {
    entries.push({
      id: i,
      start: i * 2,
      end: i * 2 + 1.5,
      text: `Subtitle ${i}`,
    });
  }
  return entries;
}

function benchmark() {
  const counts = [100, 500, 1000, 2000, 5000];
  const iterations = 10000;

  console.log(`Benchmarking NEW getCurrentSubtitle with ${iterations} iterations per count:\n`);
  console.log(`Type        | Count | Optimized (ms) | Notes`);
  console.log(`------------|-------|----------------|--------------------------`);

  for (const count of counts) {
    const entries = generateSubtitles(count);

    // SEQUENTIAL (simulating PlayerContext behavior)
    let lastIndex = -1;
    const startSeq = performance.now();
    for (let i = 0; i < iterations; i++) {
      const time = (i / 10) % (count * 2);
      const { index } = getCurrentSubtitle(entries, time, 0, lastIndex);
      if (index !== -1) lastIndex = index;
    }
    const endSeq = performance.now();
    const seqTime = endSeq - startSeq;

    console.log(`Sequential  | ${count.toString().padStart(5)} | ${seqTime.toFixed(3).padStart(14)} | Uses lastIndex hint`);

    // RANDOM (seeking)
    const startRand = performance.now();
    for (let i = 0; i < iterations; i++) {
      const time = Math.random() * count * 2;
      getCurrentSubtitle(entries, time, 0, -1); // No hint for random access
    }
    const endRand = performance.now();
    const randTime = endRand - startRand;

    console.log(`Random      | ${count.toString().padStart(5)} | ${randTime.toFixed(3).padStart(14)} | Binary search (no hint)`);
    console.log(`------------|-------|----------------|--------------------------`);
  }
}

benchmark();
