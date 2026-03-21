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
 * Optimized subtitle lookup using binary search and an index hint for sequential playback.
 * Returns both the found entry and its index.
 */
export function getCurrentSubtitleAndIndex(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0,
  lastIndex: number = -1
): { entry: SubtitleEntry | null; index: number } {
  if (entries.length === 0) return { entry: null, index: -1 };

  const adjustedTime = currentTime - delay;

  // Fast-path: Check if the current time is still within the same subtitle or the next one
  // This is O(1) for sequential playback, which is the most common case.
  if (lastIndex >= 0 && lastIndex < entries.length) {
    const entry = entries[lastIndex];
    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return { entry, index: lastIndex };
    }

    // Check next entry (common during normal playback)
    if (lastIndex + 1 < entries.length) {
      const nextEntry = entries[lastIndex + 1];
      if (adjustedTime >= nextEntry.start && adjustedTime <= nextEntry.end) {
        return { entry: nextEntry, index: lastIndex + 1 };
      }
    }
  }

  // Fallback: Binary search for the subtitle (O(log n))
  let low = 0;
  let high = entries.length - 1;

  while (low <= high) {
    const mid = (low + high) >>> 1;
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

export function getCurrentSubtitle(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0
): SubtitleEntry | null {
  return getCurrentSubtitleAndIndex(entries, currentTime, delay).entry;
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
