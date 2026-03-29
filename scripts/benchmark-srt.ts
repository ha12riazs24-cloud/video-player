
import { parseSRT, getCurrentSubtitle, SubtitleEntry } from '../utils/srtParser';

// Mock SRT data with 2000 entries
function generateMockSRT(count: number): string {
  let srt = '';
  for (let i = 1; i <= count; i++) {
    const start = (i - 1) * 2;
    const end = start + 1.5;
    const pad = (n: number) => n.toString().padStart(2, '0');
    const format = (s: number) => {
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = Math.floor(s % 60);
      const ms = Math.floor((s % 1) * 1000);
      return `${pad(h)}:${pad(m)}:${pad(sec)},${ms.toString().padStart(3, '0')}`;
    };
    srt += `${i}\n${format(start)} --> ${format(end)}\nSubtitle ${i} content\n\n`;
  }
  return srt;
}

const subtitleCount = 2000;
const srtContent = generateMockSRT(subtitleCount);
const entries = parseSRT(srtContent);

function benchmark() {
  console.log(`Benchmarking ${subtitleCount} subtitles...`);

  // Sequential access (common for playback)
  const startSeq = performance.now();
  let foundSeq = 0;
  let hint = -1;
  for (let t = 0; t < subtitleCount * 2; t += 0.1) {
    const { entry, index } = getCurrentSubtitle(entries, t, 0, hint);
    if (entry) {
      foundSeq++;
      hint = index;
    }
  }
  const endSeq = performance.now();
  console.log(`Sequential access: ${(endSeq - startSeq).toFixed(4)}ms (${foundSeq} hits)`);

  // Random access (common for seeking)
  const startRand = performance.now();
  let foundRand = 0;
  for (let i = 0; i < 1000; i++) {
    const t = Math.random() * subtitleCount * 2;
    const { entry } = getCurrentSubtitle(entries, t);
    if (entry) foundRand++;
  }
  const endRand = performance.now();
  console.log(`Random access (1000 lookups): ${(endRand - startRand).toFixed(4)}ms (${foundRand} hits)`);
}

benchmark();
