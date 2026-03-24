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

  // Ensure entries are sorted by start time for binary search optimization
  return entries.sort((a, b) => a.start - b.start);
}

/**
 * Finds the index of the subtitle for a given time.
 * Performance: O(1) for sequential playback (using hint), O(log n) for seeks.
 */
export function findSubtitleIndex(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0,
  lastIndex: number = -1
): number {
  if (entries.length === 0) return -1;
  const time = currentTime - delay;

  // 1. O(1) Sequential Playback Fast-path
  // If we're still in the same subtitle, or the next one (common during playback)
  if (lastIndex >= 0 && lastIndex < entries.length) {
    const current = entries[lastIndex];
    if (time >= current.start && time <= current.end) return lastIndex;

    const next = lastIndex + 1 < entries.length ? entries[lastIndex + 1] : null;
    if (next && time >= next.start && time <= next.end) return lastIndex + 1;
  }

  // 2. O(log n) Binary Search (Fallback for seeks)
  let low = 0;
  let high = entries.length - 1;

  while (low <= high) {
    const mid = (low + high) >>> 1;
    const entry = entries[mid];

    if (time >= entry.start && time <= entry.end) {
      return mid;
    } else if (time < entry.start) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  return -1;
}

export function getCurrentSubtitle(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0,
  lastIndex: number = -1
): SubtitleEntry | null {
  const index = findSubtitleIndex(entries, currentTime, delay, lastIndex);
  return index !== -1 ? entries[index] : null;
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
