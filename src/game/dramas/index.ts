// Finds the best stories in the history so far. Every kind gets a chance before any kind gets a second one.
import { upper } from '../../sim/core';
import type { World } from '../../sim/types';
import { FINDERS, type Drama } from './kinds';

export type { Drama } from './kinds';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const MOST = 14;
const number = (key: string) => {
  let n = 7;
  for (let i = 0; i < key.length; i++) n = (Math.imul(n, 31) + key.charCodeAt(i)) >>> 0;
  return (n % 1e9) + 1;
};
const neat = (d: Drama): Drama => ({
  ...d,
  id: number(d.key),
  line: upper(cap(d.line)),
  cast: d.cast.map(c => ({ who: cap(c.who), what: c.what })),
  acts: d.acts.map(a => ({ ...a, to: Math.max(a.from, a.to), text: upper(cap(a.text)) })),
});
/** The best dramas of this world, strongest first, with no two about the same thing. */
export function dramas(w: World): Drama[] {
  const heaps = FINDERS.map(find => find(w).sort((a, b) => b.pull - a.pull || a.from - b.from));
  const used = new Set<string>();
  const out: Drama[] = [];
  for (let round = 0; round < 4 && out.length < MOST; round++) {
    const next = heaps
      .map(heap => {
        while (heap.length && heap[0].tags.some(t => used.has(t))) heap.shift();
        return heap.shift();
      })
      .filter(d => !!d)
      .sort((a, b) => b.pull - a.pull);
    for (const d of next) {
      if (out.length >= MOST || d.tags.some(t => used.has(t))) continue;
      d.tags.forEach(t => used.add(t));
      out.push(d);
    }
  }
  return out.sort((a, b) => b.pull - a.pull).map(neat);
}
