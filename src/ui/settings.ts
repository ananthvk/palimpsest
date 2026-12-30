// What the player likes, kept in this browser. Nothing here touches the simulation, so it never changes a world.
import { useSyncExternalStore } from 'react';

/** Simple: still and light. Normal: gentle movement. Rich: everything. */
export type Look = 'simple' | 'normal' | 'rich';
/** One line for each switch: key, name, what it does, and whether each look has it on. New effects add a line here. */
export const SWITCHES = [
  {
    key: 'figures',
    name: 'People and carts on the map',
    note: 'Travellers, soldiers, ships and trains',
    on: { simple: false, normal: true, rich: true },
  },
  {
    key: 'wild',
    name: 'Animals and fish',
    note: 'Seen when you look closely',
    on: { simple: false, normal: true, rich: true },
  },
  {
    key: 'water',
    name: 'Moving water',
    note: 'Rivers that run, small waves at sea and surf on the shore',
    on: { simple: false, normal: true, rich: true },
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
    name: 'Deeper hills',
    note: 'Stronger light and shade on the land',
    on: { simple: false, normal: false, rich: true },
  },
  {
    key: 'captions',
    name: 'Event captions',
    note: 'Short notes over the map when something happens',
    on: { simple: true, normal: true, rich: true },
  },
] as const satisfies readonly { key: string; name: string; note: string; on: Record<Look, boolean> }[];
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
  for (const f of subs) f();
};
/** Ask this from anywhere, also every frame: `if (on('wild')) …`. A person who asks their device for less motion still decides here. */
export const on = (k: Switch): boolean => kept.own[k] ?? SWITCHES.find(s => s.key === k)!.on[kept.look];
export const look = () => kept.look;
/** Pick a look. It clears switches set by hand. */
export const setLook = (l: Look) => put({ ...kept, look: l, own: {} });
export const setSwitch = (k: Switch, v: boolean) => put({ ...kept, own: { ...kept.own, [k]: v } });
/** Anything else worth remembering between visits, such as a chosen speed. */
export const recall = <T>(k: string, or: T): T => (kept[k] as T) ?? or;
export const remember = (k: string, v: unknown) => put({ ...kept, [k]: v });
export const useSettings = () =>
  useSyncExternalStore(
    f => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => kept,
  );
