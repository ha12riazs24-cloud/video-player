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

  // Sort by start time for O(log n) binary search compatibility
  return entries.sort((a, b) => a.start - b.start);
}

/**
 * Optimized subtitle lookup returning both entry and its index.
 * Useful for performance-critical parts like the player loop where O(1) index hint is needed.
 */
export function getCurrentSubtitleWithIndex(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0,
  lastIndex: number = -1
): { entry: SubtitleEntry | null; index: number } {
  if (entries.length === 0) return { entry: null, index: -1 };
  const adjustedTime = currentTime - delay;

  // Fast-path: Check next entry (O(1) during normal sequential playback)
  if (lastIndex >= 0 && lastIndex < entries.length - 1) {
    const nextIdx = lastIndex + 1;
    const next = entries[nextIdx];
    if (adjustedTime >= next.start && adjustedTime <= next.end) {
      return { entry: next, index: nextIdx };
    }
  }

  // Fast-path: Check current entry (O(1) if still within same segment)
  if (lastIndex >= 0 && lastIndex < entries.length) {
    const curr = entries[lastIndex];
    if (adjustedTime >= curr.start && adjustedTime <= curr.end) {
      return { entry: curr, index: lastIndex };
    }
  }

  // O(log n) binary search for random access or seeking
  let left = 0;
  let right = entries.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const entry = entries[mid];

    if (adjustedTime >= entry.start && adjustedTime <= entry.end) {
      return { entry, index: mid };
    }

    if (adjustedTime < entry.start) {
      right = mid - 1;
    } else {
      left = mid + 1;
    }
  }

  return { entry: null, index: -1 };
}

/**
 * Gets the subtitle entry at a specific time.
 * Maintained for backward compatibility and simple use cases.
 */
export function getCurrentSubtitle(
  entries: SubtitleEntry[],
  currentTime: number,
  delay: number = 0
): SubtitleEntry | null {
  return getCurrentSubtitleWithIndex(entries, currentTime, delay).entry;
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
