// What the player likes, kept in this browser. Nothing here touches the simulation, so it never changes a world.
import { SAY } from '../words/screen';
import { useSyncExternalStore } from 'react';

/** Simple: still and light. Normal: gentle movement. Rich: everything. */
export type Look = 'simple' | 'normal' | 'rich';
export interface SwitchLine {
  key: string;
  name: string;
  note: string;
  on: Record<Look, boolean>;
  group?: string;
}
/** When things hold still: as the device asks, always, or never. */
export type Motion = 'device' | 'always' | 'never';
/**
 * One line for each switch: key, name, what it does, and whether each look has it on. New effects add a line here and
 * the settings panel shows it. `group` is the heading it sits under. Without one it goes under "On the map".
 */
export const SWITCHES = [
  {
    key: 'figures',
    name: 'People and carts on the map',
    note: 'Travellers, soldiers, ships and trains',
    on: { simple: false, normal: true, rich: true },
  },
  {
    key: 'float',
    name: 'Cities that sway',
    note: 'Floating islands and walking towns move a little',
    group: SAY.onTheMap,
    on: { simple: false, normal: true, rich: true },
  },
  {
    key: 'wild',
    name: 'Animals and fish',
    note: 'Seen when you look closely',
    on: { simple: false, normal: true, rich: true },
  },
  {
    key: 'citylife',
    name: 'Life in city plans',
    note: 'People, carts, boats and smoke when you open a city',
    group: SAY.onTheMap,
    on: { simple: false, normal: true, rich: true },
  },
  {
    key: 'slant',
    name: 'Cities at an angle',
    note: 'City plans open as a slanted view with walls and roofs, not from straight above',
    group: SAY.onTheMap,
    on: { simple: false, normal: false, rich: false },
  },
  {
    key: 'water',
    name: 'Moving water',
    note: 'Rivers that run, small waves at sea and surf on the shore',
    on: { simple: false, normal: true, rich: true },
  },
  {
    key: 'seanames',
    name: 'Names of waters',
    note: 'What the peoples on the shore call their seas, straits, bays and rivers',
    group: SAY.onTheMap,
    on: { simple: true, normal: true, rich: true },
  },
  {
    key: 'clouds',
    name: 'Cloud shadows',
    note: 'Slow shadows over land and sea',
    on: { simple: false, normal: false, rich: true },
  },
  {
    key: 'woods',
    name: 'Detailed trees and houses',
    note: 'Close up, the plants of each country and the houses of each people',
    on: { simple: false, normal: false, rich: true },
  },
  {
    key: 'relief',
    name: 'Fine mountains',
    note: 'Ridges, valleys and light worked out in detail. For strong graphics cards',
    on: { simple: false, normal: false, rich: true },
  },
  {
    key: 'grid',
    name: 'Latitude and longitude',
    note: 'Lines on the map with their degrees, as in an atlas',
    on: { simple: false, normal: false, rich: false },
  },
  {
    key: 'captions',
    name: 'Event captions',
    note: 'Short notes over the map when something happens',
    on: { simple: true, normal: true, rich: true },
  },
  {
    key: 'events',
    group: 'Beside the map',
    name: SAY.worldEvents,
    note: 'The list of great events, on screens with room for it',
    on: { simple: true, normal: true, rich: true },
  },
  {
    key: 'hints',
    group: 'Beside the map',
    name: 'First steps',
    note: 'A few tips when you begin a new way of playing',
    on: { simple: true, normal: true, rich: true },
  },
  {
    key: 'heed',
    group: 'Beside the map',
    name: 'Slow down when asked',
    note: 'Fast time eases for a while when a prayer, an offer or a plot reaches you',
    on: { simple: true, normal: true, rich: true },
  },
  {
    key: 'marks',
    group: 'Beside the map',
    name: 'Events on the timeline',
    note: 'Signs you can press, once you zoom in',
    on: { simple: true, normal: true, rich: true },
  },
] as const satisfies readonly SwitchLine[];
export type Switch = (typeof SWITCHES)[number]['key'];
interface Kept {
  look: Look;
  own: Partial<Record<Switch, boolean>>;
  [more: string]: unknown;
}
const KEY = 'elsewhen-settings';
const read = (): Kept => {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? '') as Kept;
    if (k && k.look) return { ...k, own: k.own ?? {} };
  } catch {
    /* first visit, or a private window */
  }
  return { look: 'normal', own: {} };
};
let kept = read();
const subs = new Set<() => void>();
const put = (k: Kept) => {
  kept = k;
  try {
    localStorage.setItem(KEY, JSON.stringify(k));
  } catch {
    /* private window */
  }
  apply();
  for (const f of subs) f();
};
/** Ask this from anywhere, also every frame: `if (on('wild')) …`. A person who asks their device for less motion still decides here. */
export const on = (k: Switch): boolean => kept.own[k] ?? SWITCHES.find(s => s.key === k)!.on[kept.look];
export const look = () => kept.look;
/** Pick a look. It clears switches set by hand, but only those the looks disagree about. */
export const setLook = (l: Look) => {
  const own = { ...kept.own };
  for (const s of SWITCHES) if (new Set(Object.values(s.on)).size > 1) delete own[s.key];
  put({ ...kept, look: l, own });
};
export const setSwitch = (k: Switch, v: boolean) => put({ ...kept, own: { ...kept.own, [k]: v } });
/** Anything else worth remembering between visits, such as a chosen speed. */
export const recall = <T>(k: string, or: T): T => (kept[k] as T) ?? or;
export const remember = (k: string, v: unknown) => put({ ...kept, [k]: v });
/** Everything as it was on the first visit. Gives back a way to undo it. */
export const putBack = () => {
  const before = kept;
  put({ look: 'normal', own: {} });
  return () => put(before);
};
/** Be told when any setting changes. */
export const onSettings = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useSettings = () => useSyncExternalStore(onSettings, () => kept);

/** Tests read this file outside a browser. */
const page = typeof document === 'undefined' ? null : document.documentElement;
const asked = page ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let calm = false;
/** True when nothing should move for show. Cheap enough to ask every frame. */
export const still = () => calm;
/** Settings that the styles need to know about are put on the page itself. */
function apply() {
  const motion = recall<Motion>('motion', 'device');
  calm = motion === 'always' || (motion === 'device' && !!asked?.matches);
  page?.classList.toggle('calm', calm);
  page?.style.setProperty('--text', String(recall('text', 1)));
}
asked?.addEventListener('change', () => put(kept));
apply();
