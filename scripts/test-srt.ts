import { SubtitleEntry, getCurrentSubtitle } from '../utils/srtParser';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

const entries: SubtitleEntry[] = [
  { id: 1, start: 0, end: 2, text: 'A' },
  { id: 2, start: 3, end: 5, text: 'B' },
  { id: 3, start: 6, end: 8, text: 'C' },
  { id: 4, start: 9, end: 11, text: 'D' },
];

console.log('Testing getCurrentSubtitle...');

// Edge case: empty list
assert(getCurrentSubtitle([], 1).entry === null, 'Empty list');

// Case: before first
assert(getCurrentSubtitle(entries, -1).entry === null, 'Before first');

// Case: in first
const first = getCurrentSubtitle(entries, 1);
assert(first.entry?.text === 'A' && first.index === 0, 'In first');

// Case: in gap
assert(getCurrentSubtitle(entries, 2.5).entry === null, 'In gap');

// Case: in last
const last = getCurrentSubtitle(entries, 10);
assert(last.entry?.text === 'D' && last.index === 3, 'In last');

// Case: after last
assert(getCurrentSubtitle(entries, 12).entry === null, 'After last');

// Sequential access (fast path)
let res = getCurrentSubtitle(entries, 1, 0, -1);
assert(res.entry?.text === 'A' && res.index === 0, 'Sequential A');
res = getCurrentSubtitle(entries, 1.5, 0, 0);
assert(res.entry?.text === 'A' && res.index === 0, 'Sequential A (stay)');
res = getCurrentSubtitle(entries, 4, 0, 0);
assert(res.entry?.text === 'B' && res.index === 1, 'Sequential B (next)');

// Random access (binary search fallback)
res = getCurrentSubtitle(entries, 7, 0, 1);
assert(res.entry?.text === 'C' && res.index === 2, 'Random C');

console.log('All tests passed!');
