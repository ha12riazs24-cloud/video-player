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
    if (lines.length < 2) continue;

    const idStr = lines[0].trim();
    const id = parseInt(idStr, 10);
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
      .replace(/<[^>]+>/g, '')
      .trim();

    entries.push({ id, start, end, text });
  }

  // Ensure entries are sorted by start time for binary search
  return entries.sort((a, b) => a.start - b.start);
}

/**
 * Finds the current subtitle entry based on the current time.
 * Uses binary search (O(log n)) for random access and an index hint (O(1)) for sequential playback.
 */
export function getCurrentSubtitle(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0,
  indexHint: number = -1
): { entry: SubtitleEntry | null; index: number } {
  if (entries.length === 0) return { entry: null, index: -1 };

  const adjustedTime = currentTime - delay;

  // 1. O(1) Fast-path: Check the hinted index (sequential playback)
  if (indexHint >= 0 && indexHint < entries.length) {
    const hintEntry = entries[indexHint];
    if (adjustedTime >= hintEntry.start && adjustedTime <= hintEntry.end) {
      return { entry: hintEntry, index: indexHint };
    }
    // Check the next entry (most common case for continuous playback)
    const nextIdx = indexHint + 1;
    if (nextIdx < entries.length) {
      const nextEntry = entries[nextIdx];
      if (adjustedTime >= nextEntry.start && adjustedTime <= nextEntry.end) {
        return { entry: nextEntry, index: nextIdx };
      }
    }
  }

  // 2. O(log n) Binary search: Find the entry (random access/seeking)
  let low = 0;
  let high = entries.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const entry = entries[mid];

    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return { entry, index: mid };
    }

    if (adjustedTime < entry.start) {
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
