import { clamp, dpow } from './dmath';
import { pick, rnd, type HasRng } from './rng';
import { TECHS, has, TK } from './tech';
import { GATHERINGS } from './gatherings';
import { STATE_WORDS } from './styles';
import { raceOf } from './race';
import { fit } from './voice';
import { packOf } from './fiction';
import { isReal } from './real';
import { fair } from './real/belief';
import { num } from './rules';
import type { Ev, EvKind, Polity, World, City, Culture, Religion } from './types';

export const LAW = {
  growth: 0.018,
  migrate: 0.05,
  assimilate: 0.005,
  diffuse: 0.16,
  invent: 0.00026,
  asabUp: 0.028,
  asabDown: 0.0045,
  claim: 1,
};
export function ev(w: World, k: EvKind, i: number, s: string, c = -1): Ev | null {
  if (isReal(w) && !fair(w, s)) return null;
  const race = w.m.nat?.folk[0].race && c >= 0 ? raceOf(w, w.cul[c]) : undefined;
  if (race) s = fit(w.m, race.words, s);
  const e: Ev = { y: w.year, k, i: heed(w, k, i, s), s: upper(agree(s)), c };
  w.out.push(e);
  return e;
}
const NEWS = {
  /** Years after which half of an old story is forgotten. */ fade: 60,
  /** How often something may be told before it is no longer news, and how often a war may begin the same way. */
  often: 1.2,
  wars: 5,
  /** The same for what the whole world talks about. */ great: 2.5,
};
/**
 * What happens every few years is no longer news. A telling that has been heard too often lately goes down one step, from
 * the chronicle to the small notes. It still happened, and whoever looks up the place still finds it.
 */
function heed(w: World, k: EvKind, i: number, s: string): number {
  if ((i !== 1 && i !== 2) || (k === 'god' && !w.pan?.by)) return i;
  const told = (w.told ??= {});
  const key = bare(s.split('. ')[0]);
  const last = told[key];
  const worn = last ? last[0] * dpow(0.5, (w.year - last[1]) / NEWS.fade) : 0;
  told[key] = [worn + 1, w.year];
  if (w.year % 100 === 0 && w.toldY !== w.year) {
    w.toldY = w.year;
    for (const q of Object.keys(told)) if (w.year - told[q][1] > NEWS.fade * 4) delete told[q];
  }
  const small = k === 'war' ? NEWS.wars : NEWS.often;
  if (i === 1) return worn >= small ? 0 : 1;
  return worn >= NEWS.great + small ? 0 : worn >= NEWS.great ? 1 : 2;
}
const PLURAL: Record<string, string> = {
  is: 'are',
  'moves its': 'move their',
  'rises again: its': 'rise again: their',
  marches: 'march',
  embraces: 'embrace',
  chooses: 'choose',
  recognises: 'recognise',
  was: 'were',
  has: 'have',
  goes: 'go',
};
/** The Clans of Vel march, the Kingdom of Vel marches. */
/** Writes down that a city was hurt, for its map. The latest dozen are kept. */
export const scar = (w: World, c: City, harm: number, how: string) => {
  const s = (c.scars ??= []);
  const l = s[s.length - 1];
  if (l && l[0] === w.year) {
    if (harm > l[1]) s[s.length - 1] = [w.year, harm, how];
  } else {
    s.push([w.year, harm, how]);
    if (s.length > 12) s.shift();
  }
};
export const agree = (s: string) =>
  s.replace(
    /((?:^|[.:] )[Tt]he \[\[p\d+\|(?:Clans of [^\]]+|Free (?:Towns|Lands|Folk|Councils) of [^\]]+|[^\]]+ Tribes)\]\] )(is|moves its|rises again: its|marches|embraces|chooses|recognises|bends|stops|conquers|swallows|inherits|becomes|absorbs|burns|falls|breaks|drinks|leaves|feeds|learns|attacks|declares|takes|joins|closes|allows|sends|forbids|ends|was|has|goes|gives|loses|builds|begins|pays|wins|starts)\b/g,
    (_, a: string, v: string) => a + (PLURAL[v] ?? v.slice(0, v.endsWith('sses') ? -2 : -1)),
  );
/** Picks a line that has not been used lately, so the chronicle does not repeat itself. */
export function fresh(w: World, a: string[]): string {
  const when = a.map(x => w.said.lastIndexOf(bare(x)));
  const old = Math.min(...when);
  const s = pick(
    w,
    a.filter((_, i) => when[i] === old),
  );
  const k = bare(s);
  const at = w.said.lastIndexOf(k);
  if (at >= 0) w.said.splice(at, 1);
  w.said.push(k);
  if (w.said.length > 520) w.said.shift();
  return s;
}
/** What is left of a line without its names and numbers. */
const bare = (x: string) => x.replace(/\[\[[^\]]*\]\]|\d+|\b[A-Z]\S*/g, '_').replace(/\bthe _/g, '_');
/**
 * Builds a line out of parts. Three lists of six make 216 lines. Each part is any of the half that was not used lately:
 * taking always the oldest would run the lists round in step, and pair the same parts for ever.
 */
export function woven(w: World, ...parts: string[][]): string {
  return parts
    .map(list => {
      const when = new Map(list.map(x => [x, w.said.lastIndexOf(bare(x))]));
      const halfway = [...when.values()].sort((a, b) => a - b)[(list.length - 1) >> 1];
      // Everything as rested as the last of that half may be picked too. Otherwise a list that nobody has heard for long,
      // where all are equal, would only ever give its first half.
      const rested = list.filter(x => when.get(x)! <= halfway);
      return fresh(w, [pick(w, rested)]);
    })
    .join('');
}
/** Names built from ordinary words take an article: the Kingdom of Vel, but plain Vel. */
const SEATS = new RegExp(`^(New |Upper |Greater |Old |High )?(${STATE_WORDS.join('|')}) of `);
const FAITHS = new RegExp(`^(\\S+ )?(${GATHERINGS.join('|')}) of `);
export const the = (n: string) =>
  SEATS.test(n) ||
  FAITHS.test(n) ||
  /^(New |Upper |Greater |Old |High )?(Kingdom|Chiefdom|City|Republic|Holy State|United States|Clans) of |^Reformed | (Principality|Kingdom|Empire|League|Horde|Host|Moot|Republic|Archipelago|Commonwealth|Tribes|Ways|Spirits|Rites|Ancestors|Fires|Totems)$/.test(
    n,
  )
    ? `the ${n}`
    : n;
const art = (n: string) => (the(n) === n ? '' : 'the ');
export const upper = (s: string) => s.replace(/(^|[.?!] )the (?=\[\[|[A-Z])/g, '$1The ');
export const P = (p: Polity) => `${art(p.name)}[[p${p.id}|${p.name}]]`;
export const C = (c: Culture) => `[[c${c.id}|${c.name}]]`;
export const F = (r: Religion) => `${art(r.name)}[[r${r.id}|${r.name}]]`;
/** A war, with a link to its page. */
export const nameOf = (x: { id: number; name: string }) => `[[w${x.id}|${x.name}]]`;
export const V = (c: City) => `[[t${c.id}|${c.name}]]`;

/** Bright-ish print inks. Hue steps by the golden angle so neighbours in time differ. */
export function ink(w: HasRng, i: number, s0 = 0.34, l0 = 0.56): number {
  const h = (i * 0.61803 + 0.07 + rnd(w) * 0.06) % 1;
  const s = s0 + rnd(w) * 0.24;
  const l = l0 + rnd(w) * 0.17;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    t = (t + 1) % 1;
    return Math.round(
      255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p),
    );
  };
  return (f(h + 1 / 3) << 16) | (f(h) << 8) | f(h - 1 / 3);
}
const apart = (a: number, b: number) => {
  const r = ((a >> 16) & 255) - ((b >> 16) & 255);
  const g = ((a >> 8) & 255) - ((b >> 8) & 255);
  const q = (a & 255) - (b & 255);
  return r * r * 0.7 + g * g * 1.2 + q * q * 0.6;
};
/** Map makers do not paint two great neighbours the same. When it happens, the younger one gets a new colour. */
export function tints(w: World) {
  if (w.year % 5) return;
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.cells < 40) continue;
    const nb: Polity[] = [];
    for (const [q, r] of p.relto) {
      if (r.border > 0 && !w.pol[q].died && w.pol[q].cells > 25) nb.push(w.pol[q]);
    }
    if (
      !nb.some(q => (q.born < p.born || (q.born === p.born && q.id < p.id)) && apart(p.color, q.color) < 1900)
    ) {
      continue;
    }
    let best = p.color;
    let bs = -1;
    for (let k = 0; k < 14; k++) {
      const c = ink(w, id + k * 1.31);
      let d = 1e9;
      for (const q of nb) d = Math.min(d, apart(c, q.color));
      if (d > bs) {
        bs = d;
        best = c;
      }
    }
    p.color = best;
  }
}
function mixSlot(a: Uint16Array, b: Uint16Array, m: Float32Array, i: number, c: number, f: number) {
  if (f <= 0 || !c) return;
  if (a[i] === c) {
    m[i] *= 1 - f;
    return;
  }
  if (!a[i]) {
    a[i] = c;
    m[i] = 0;
    return;
  }
  if (b[i] === c) m[i] = m[i] * (1 - f) + f;
  else if (!b[i] || m[i] * (1 - f) < f) {
    b[i] = c;
    m[i] = f;
  } else return;
  if (m[i] > 0.5) {
    const t = a[i];
    a[i] = b[i];
    b[i] = t;
    m[i] = 1 - m[i];
  }
}
export const addCul = (w: World, i: number, c: number, f: number) => mixSlot(w.cul, w.cul2, w.mix, i, c, f);
export const addRel = (w: World, i: number, r: number, f: number) => mixSlot(w.rel, w.rel2, w.rmix, i, r, f);

/** The age in which work on the fields stops being done by muscle. */
const ENGINES = TECHS[TK.steam].era;
/** What one such craft adds, against the old crafts of the field. */
const MACHINED = 2.5;
/** How much food one unit of good land gives, from what its people know. */
export function setFood(w: World, i: number) {
  const m = w.m;
  const wild = m.nat?.forage ?? 1;
  let f = 0.12 * wild;
  // An engine in the field and bread from the air feed far more than any plough did.
  const engines = MACHINED * num(w, 'energy.harvest');
  const k0 = w.k0[i];
  const k1 = w.k1[i];
  for (const t of TECHS) {
    if (t.food && has(k0, k1, t.id)) {
      f +=
        t.key === 'irrigation'
          ? t.food * clamp(m.flux[i] / 25, 0.08, 1)
          : t.key === 'herding'
            ? 0
            : t.era >= ENGINES
              ? t.food * engines
              : t.food;
    }
  }
  // Pasture depends on grass, not on soil.
  const herd = has(k0, k1, TK.herding) ? 0.12 * m.graze[i] : 0;
  const herds = m.nat?.herd ?? 1;
  const fish = m.coast[i] && has(k0, k1, TK.boats) ? 0.07 * wild : 0;
  const plenty = packOf(w.cfg)?.plenty ?? 1;
  w.food[i] = 26 * plenty * (m.fert[i] * f + herd * herds + fish + 0.006);
}
/** Peoples of another kind marry in slowly, understand each other badly, and do not share a cradle. */
export const kin = (w: World, a: number, b: number) =>
  (w.cultures[a]?.kind ?? 0) === (w.cultures[b]?.kind ?? 0);
export const know = (w: World, i: number, t: number) => has(w.k0[i], w.k1[i], t);
export function learn(w: World, i: number, t: number) {
  if (t < 32) w.k0[i] |= 1 << t;
  else w.k1[i] |= 1 << (t - 32);
  setFood(w, i);
}
export function forget(w: World, i: number, t: number) {
  if (t < 32) w.k0[i] &= ~(1 << t);
  else w.k1[i] &= ~(1 << (t - 32));
  setFood(w, i);
}

// Scratch indexes, rebuilt at the start of every tick and never saved.
export const idx = { start: new Int32Array(1), list: new Int32Array(1) };
export function index(w: World) {
  const np = w.pol.length;
  const lc = w.m.landCells;
  if (idx.start.length < np + 2) idx.start = new Int32Array(np * 2 + 64);
  idx.list = new Int32Array(lc.length); // fresh, so a list someone is still walking never shifts under them
  const st = idx.start;
  st.fill(0);
  for (const i of lc) st[w.own[i] + 1]++;
  for (let k = 0; k <= np; k++) st[k + 1] += st[k];
  const at = st.slice(0, np + 1);
  for (const i of lc) idx.list[at[w.own[i]]++] = i;
}
export const cellsOf = (p: number) => idx.list.subarray(idx.start[p], idx.start[p + 1]);
/** What a realm holds at this very moment. `cellsOf` is from the last count, and misses what was won since. */
export const landNow = (w: World, p: number) => w.m.landCells.filter(i => w.own[i] === p);
export const holder = (w: World, i: number) => w.occ[i] || w.own[i];
export const rankOf = (w: World, a: number): number => {
  let n = 0;
  while (w.pol[a]?.over && n++ < 5) a = w.pol[a].over;
  return a;
};
