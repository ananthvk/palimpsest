// The knobs of the world. Each one scales a law everywhere, and everything downstream follows.
import { ev } from './core';
import type { World } from './types';
export const L = { war: 0, faith: 1, speech: 2, learning: 3, loyalty: 4, calamity: 5, bounty: 6 } as const;
export const STRENGTH = [0.1, 0.35, 0.65, 1, 1.7, 3, 6];
export const LEVELS = ['almost none', 'faint', 'weak', 'natural', 'strong', 'fierce', 'beyond reason'];
export const KNOBS: { name: string; low: string; high: string; down: string; up: string }[] = [
  {
    name: 'Hunger for war',
    low: 'Neighbours leave each other alone',
    high: 'Every spring is a campaign season',
    down: 'Swords grow heavy',
    up: 'Every ruler wakes up wanting more',
  },
  {
    name: 'Fervour',
    low: 'Belief stays at home',
    high: 'Prophets on every corner',
    down: 'Prayers grow quieter',
    up: 'The air is thick with prophecy',
  },
  {
    name: 'Drift of speech',
    low: 'Words hold still',
    high: 'Grandchildren need translators',
    down: 'Words hold still in the mouth',
    up: 'Tongues will not stay put',
  },
  {
    name: 'Curiosity',
    low: 'What was good enough stays',
    high: 'New ideas every year',
    down: 'No one asks why any more',
    up: 'Everyone is asking why',
  },
  {
    name: 'Loyalty',
    low: 'Realms crumble quickly',
    high: 'Empires hold for centuries',
    down: 'Oaths weigh less than they did',
    up: 'Oaths begin to hold',
  },
  {
    name: 'Calamity',
    low: 'Mild skies, still ground',
    high: 'Drought, quake and plague',
    down: 'The sky and the ground lie still',
    up: 'The sky darkens and does not clear',
  },
  {
    name: 'Bounty of the land',
    low: 'Thin soil, few people',
    high: 'Fields that never fail',
    down: 'The soil turns thin',
    up: 'Everything planted grows',
  },
];
/** Ready-made worlds: a level for each law, in order. */
export const WORLDS: { key: string; name: string; note: string; set: number[] }[] = [
  {
    key: 'nature',
    name: 'As nature made it',
    note: 'Every law at its natural strength.',
    set: [3, 3, 3, 3, 3, 3, 3],
  },
  {
    key: 'iron',
    name: 'The iron world',
    note: 'Thin soil, sharp swords, no patience.',
    set: [6, 2, 3, 3, 2, 3, 2],
  },
  {
    key: 'prophets',
    name: 'The age of prophets',
    note: 'Everyone hears a voice, and none of them agree.',
    set: [4, 6, 3, 1, 3, 4, 3],
  },
  {
    key: 'babel',
    name: 'Babel',
    note: 'Speech will not hold still, and nor will borders.',
    set: [2, 3, 6, 3, 1, 3, 4],
  },
  {
    key: 'empires',
    name: 'Empires without end',
    note: 'Oaths hold for a thousand years.',
    set: [5, 3, 0, 3, 6, 2, 3],
  },
  {
    key: 'peace',
    name: 'The gentle world',
    note: 'Full granaries, idle swords, curious children.',
    set: [0, 2, 3, 5, 4, 0, 5],
  },
  {
    key: 'cruel',
    name: 'The cruel earth',
    note: 'The ground shakes and the rain forgets.',
    set: [3, 5, 3, 3, 3, 6, 1],
  },
  {
    key: 'hurry',
    name: 'The world in a hurry',
    note: 'Bronze by breakfast, steam by supper.',
    set: [3, 3, 3, 6, 4, 2, 6],
  },
];
/** `c` packs which law and how strong: law * 10 + level. */
export function setLaw(w: World, c: number): string {
  const k = Math.floor(c / 10);
  const v = c % 10;
  if (!KNOBS[k] || !STRENGTH[v]) return 'No such law.';
  const was = w.laws[k];
  const now = STRENGTH[v];
  if (was === now) return '';
  w.laws[k] = now;
  ev(
    w,
    'god',
    2,
    v === 3 ? `${KNOBS[k].name} returns to its natural measure` : now > was ? KNOBS[k].up : KNOBS[k].down,
    -1,
  );
  return '';
}
