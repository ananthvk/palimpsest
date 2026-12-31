// Reads and changes the laws of a world. The table is in list.ts.
import { bendOf } from '../bends';
import { ev } from '../core';
import { chances } from '../rng';
import type { World } from '../types';
import { ODDS, RULES, type Num, type Rule, type RuleKey } from './list';

/** What differs from the usual: `beasts` is a switch (0 is off), `beasts.odds` and the like are numbers. */
export type RuleSet = Record<string, number>;
export const ruleOf = (key: string): Rule | undefined =>
  Object.hasOwn(RULES, key) ? RULES[key as RuleKey] : undefined;
/** A setting that is not the usual one. The word of the player goes before that of the teller. */
const set = (w: World, path: string): number | undefined => w.rules?.[path] ?? bendOf(w)?.laws[path] ?? w.telling?.laws[path];
export const isOn = (w: World, key: RuleKey): boolean => (set(w, key) ?? usual(key)) !== 0;
function numOf(path: string): Num | undefined {
  const [key, name] = path.split('.');
  const r = ruleOf(key);
  if (!r || !name) return undefined;
  if (name === 'odds') return r.sure ? undefined : ODDS;
  return r.nums && Object.hasOwn(r.nums, name) ? r.nums[name] : undefined;
}
/** A number of a law, such as num(w, 'spoil.days'). Its usual value stands in list.ts. */
export const num = (w: World, path: string): number => set(w, path) ?? usualNum(path);
/** Laws ask for their numbers thousands of times a year, so the usual ones are looked up once. */
const usualNums = new Map<string, number>();
function usualNum(path: string): number {
  let v = usualNums.get(path);
  if (v === undefined) usualNums.set(path, (v = numOf(path)![2]));
  return v;
}
/** Runs a law for this year, unless it is switched off, with its chances as they were set. */
export function under(w: World, key: RuleKey, law: (w: World) => void) {
  if (!isOn(w, key)) return;
  chances.by = set(w, `${key}.odds`) ?? 1;
  try {
    law(w);
  } finally {
    chances.by = 1;
  }
}
/** Checks one setting. Gives back the number to store, or null if there is no such setting. */
function fit(path: string, v: number): number | null {
  if (!Number.isFinite(v)) return null;
  const n = numOf(path);
  if (n) return Math.min(n[1], Math.max(n[0], v));
  const r = ruleOf(path);
  return r && !r.core ? (v ? 1 : 0) : null;
}
const usual = (path: string) => numOf(path)?.[2] ?? (ruleOf(path)?.off ? 0 : 1);
/** Reads a set of laws from a link or a pasted text and leaves out what is not one. */
export function cleanRules(x: unknown): RuleSet | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const out: RuleSet = {};
  for (const [path, v] of Object.entries(x as Record<string, unknown>).sort((a, b) =>
    a[0] < b[0] ? -1 : 1,
  )) {
    const ok = typeof v === 'number' ? fit(path, v) : null;
    if (ok !== null && ok !== usual(path)) out[path] = ok;
  }
  return Object.keys(out).length ? out : undefined;
}
/** Changes a law from this year on. `v` comes in thousandths, because deeds are written in whole numbers. */
export function setRule(w: World, path: string, v: number): string {
  const ok = fit(path, v / 1000);
  if (ok === null) return 'There is no such law.';
  const rules: RuleSet = { ...w.rules };
  if (ok === usual(path)) delete rules[path];
  else rules[path] = ok;
  w.rules = Object.keys(rules).length ? rules : undefined;
  const r = ruleOf(path);
  if (r) {
    ev(
      w,
      'god',
      1,
      ok
        ? `${r.off ? 'The world has a new law' : 'A law of the world is back'}: ${r.name.toLowerCase()}`
        : `A law of the world is lifted: ${r.name.toLowerCase()}`,
      -1,
    );
  }
  return '';
}
