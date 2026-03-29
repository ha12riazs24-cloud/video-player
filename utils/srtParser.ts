export interface SubtitleEntry {
  id: number;
  start: number;
  end: number;
  text: string;
}

function parseTimecode(tc: string): number {
  const cleaned = tc.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length !== 3) return 0;
  const hours = parseFloat(parts[0]);
  const minutes = parseFloat(parts[1]);
  const seconds = parseFloat(parts[2]);
  return hours * 3600 + minutes * 60 + seconds;
}

export function parseSRT(content: string): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  const blocks = content.trim().split(/\r?\n\r?\n/);

  for (const block of blocks) {
    const lines = block.trim().split(/\r?\n/);
    if (lines.length < 3) continue;

    const id = parseInt(lines[0].trim(), 10);
    if (isNaN(id)) continue;

    const timeLine = lines[1];
    const arrowIdx = timeLine.indexOf('-->');
    if (arrowIdx === -1) continue;

    const startStr = timeLine.substring(0, arrowIdx).trim();
    const endStr = timeLine.substring(arrowIdx + 3).trim();
    const start = parseTimecode(startStr);
    const end = parseTimecode(endStr);

    const text = lines
      .slice(2)
      .join('\n')
      .replace(/<[^>]+>/g, '');

    entries.push({ id, start, end, text });
  }

  return entries.sort((a, b) => a.start - b.start);
}

/**
 * Binary search for current subtitle with O(1) fast-path for sequential access.
 * Returns the subtitle and its index if found.
 */
export function getCurrentSubtitle(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0,
  indexHint: number = -1
): { entry: SubtitleEntry | null; index: number } {
  if (entries.length === 0) return { entry: null, index: -1 };
  const t = currentTime - delay;

  // 1. Fast path: Check the hint (next or same)
  if (indexHint >= 0 && indexHint < entries.length) {
    const hint = entries[indexHint];
    if (t >= hint.start && t <= hint.end) return { entry: hint, index: indexHint };

    // Check next one (common during sequential playback)
    if (indexHint + 1 < entries.length) {
      const next = entries[indexHint + 1];
      if (t >= next.start && t <= next.end) return { entry: next, index: indexHint + 1 };
    }
  }

  // 2. Binary search (O(log n)) for random access/seek
  let low = 0;
  let high = entries.length - 1;

  while (low <= high) {
    const mid = (low + high) >>> 1;
    const entry = entries[mid];

    if (t >= entry.start && t <= entry.end) {
      return { entry, index: mid };
    } else if (t < entry.start) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  return { entry: null, index: -1 };
}

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}
