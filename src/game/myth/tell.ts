// Tells the story of one faith from beginning to end. Nothing is stored: the same faith in the same world always tells the
// same story, except that what has fallen on its land since then finds its way in.
import { hash, hash01 } from '../../sim/rng';
import type { Religion, World } from '../../sim/types';
import { REALMS, familyOf, type Deity } from './family';
import { memories, type Memory } from './deeds';
import { BEFORE, DEATH, END, FAMILY, MAKE, PEOPLE, WHY, cap, lands, type Line, type Teller } from './makings';
import { placeOf } from './place';
import { MAKINGS, mythOf, type Making, type Tone } from '../../sim/mythsettings';

export interface Myth {
  making: string;
  gods: (Deity & { does: string })[];
  /** Paragraphs. */ story: string[];
  memories: Memory[];
  /** A faith that tells it much the same way. */ like: { id: number; name: string } | null;
}
/** Faiths that split off keep the story, so follow them back to whoever told it first. */
function rootOf(w: World, r: Religion): Religion {
  let q = r;
  for (let k = 0; k < 40; k++) {
    const p = w.religions[q.parents[0]];
    if (!p || q.parents.length > 1 || p.god !== q.god || p.kind !== q.kind) break;
    q = p;
  }
  return q;
}
/** Which way of making a world this faith tells of. Neighbours borrow, as much as the settings allow. */
function makingOf(w: World, r: Religion): Making {
  const set = mythOf(w);
  const all = (Object.keys(MAKINGS) as Making[]).filter(k => !set.without.includes(k));
  if (!all.length) return 'word';
  const old = w.religions[r.parents[0]];
  const seed = w.cfg.seed;
  if (old && hash01(seed, r.id, 71) < set.alike) return makingOf(w, rootOf(w, old));
  if (hash01(seed, r.id, 72) < Math.max(0, set.alike * 2 - 1)) return all[hash(seed, 73) % all.length];
  return all[hash(seed, r.id, 74) % all.length];
}
const said = (l: Line, tone: Tone) => `${l.s}${tone === 'grave' ? '' : (l[tone] ?? '')}.`;

export function mythFor(w: World, id: number): Myth | null {
  const r0 = w.religions[id];
  if (!r0) return null;
  const r = rootOf(w, r0);
  const set = mythOf(w);
  const seed = hash(w.cfg.seed, r.id, 60);
  const p = placeOf(w, r.holy || w.cultures[r.cul].home);
  const gods = familyOf(w, r, p, set, seed);
  const pick = <T>(all: readonly T[], k: number): T => all[hash(seed, k, 61) % all.length];
  const other =
    gods.find(d => d.tie === 'rival' || d.tie === 'mate' || d.tie === 'elder') ?? gods[1] ?? gods[0];
  const t: Teller = { p, gods, a: gods[0], b: other, tone: set.tone, pick };
  const say = (l: Line) => said(l, set.tone);
  const making = makingOf(w, r);
  const before = BEFORE.filter(b => !b.needs || b.needs.some(f => p.has.includes(f)));
  const near = before.filter(b => b.needs);
  const start = pick(near.length ? near : before, 1).s;
  const story = [
    [`At first there was ${start}.`, ...MAKE[making](t).map(say)].join(' '),
    reasons(t, say).join(' '),
    relatives(t, say).join(' '),
    [say(pick(PEOPLE, 5)(t)), say(pick(DEATH, 6)(t)), say(pick(END, 7)(t))].join(' '),
  ]
    .filter(Boolean)
    .map(capSentences);
  const tree = kin(w, r0);
  return {
    making: MAKINGS[making],
    gods: gods.map(d => ({ ...d, does: `${cap(d.of)}` })),
    story,
    memories: set.deeds ? memories(w, r0, gods).map(m => ({ ...m, told: capSentences(m.told) })) : [],
    like: tree,
  };
}
/** A god called "the something" still gets a capital at the start of a sentence. */
const capSentences = (text: string) =>
  text.replace(/(^|[.!?] )([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase());
/** Two or three things about the country that need explaining. */
function reasons(t: Teller, say: (l: Line) => string): string[] {
  const things = [...lands(t.p).slice(0, 3), ...t.p.has.filter(f => !lands(t.p).includes(f))];
  const out: string[] = [];
  for (const [i, f] of things.entries()) {
    const why = WHY[f];
    if (!why || out.length === 2) continue;
    const god = t.gods.find(
      d =>
        d.realm === f ||
        (f === 'moons' && d.realm === 'moon') ||
        (f === 'ice' && d.realm === 'winter') ||
        (f === 'desert' && d.realm === 'sand'),
    );
    out.push(say(t.pick(why(t, (god ?? t.a).name), 80 + i)));
  }
  return out;
}
/** What the gods are to each other. A story needs one quarrel, and seldom has only one. */
function relatives(t: Teller, say: (l: Line) => string): string[] {
  const told = t.gods
    .slice(1)
    .map((d, i) => {
      const lines = FAMILY[d.tie]?.(t, d, d.realm ? REALMS[d.realm].thing : 'the keys');
      return lines ? say(t.pick(lines, 90 + i)) : '';
    })
    .filter(Boolean);
  return told.slice(0, 2);
}
function kin(w: World, r: Religion): Myth['like'] {
  const p = w.religions[r.parents[0]];
  return p && rootOf(w, p) === rootOf(w, r) && p.id !== r.id ? { id: p.id, name: p.name } : null;
}
