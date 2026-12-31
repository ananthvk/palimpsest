// The laws of the land. A realm keeps one book of laws. Land it takes keeps its old book until someone comes to change it,
// and a loose union lets its provinces write their own, so the same deed can be a crime on one side of a river only.
import { apart } from './around';
import { besides, because, copied, ground, weigh, type Ground } from './causes';
import { clamp } from './dmath';
import { P, V, cellsOf, ev, fresh, the } from './core';
import { bodyOf, join, type Fx } from './axes';
import { oddLaw } from './oddlaws';
import { chance, hash01, pick, rint } from './rng';
import { TK, has } from './tech';
import { AT, SUBJECTS, type Subject } from './subjects';
import { mend } from './realm';
import type { Polity, World } from './types';

/** Stance, punishment (0 none), year, reason, and who made it. Never changed in place, so books can share them. */
export type Law = readonly [stance: number, punish: number, year: number, why: string, by: string];
export interface Odd {
  say: string;
  why: string;
  y: number;
  by: string;
  punish: number;
}
export interface Code {
  id: number;
  pol: number;
  /** The town a provincial book belongs to. 0 for the book of the realm. */ seat: number;
  /** Whose law it was, when it is the old law of land that was taken. */ kept: string;
  y: number;
  laws: (Law | 0)[];
  odd: Odd[];
  fx: Fx;
  /** Provinces under it, counted now and then. */ n: number;
  /** The last time everything was written down at once. */ great?: {
    name: string;
    y: number;
    by: string;
    n: number;
  };
}
export const STATUTES = {
  /** Years between looks at one realm's laws, and at where they run. */ look: 4,
  bounds: 10,
  /** How sure one must be to change a law that is already there. */ habit: 0.3,
  /** How much a people's own taste counts against reasons. */ taste: 0.4,
  /** How much neighbours are copied. */ copy: 0.22,
  /** Chance per look of a great book of laws, where everything speaks for it. */ great: 0.05,
  /** Laws can bend the numbers of a realm by at most this much. */ most: 0.12,
  /** Own laws of a province take this off its anger. */ own: 0.012,
};

// ---- Punishments, from light to heavy. The first field is how heavy, from 0 to 1.
interface Pain {
  at: number;
  say: string | ((w: World) => string);
  if?: (g: Ground) => boolean;
}
const late = (g: Ground) => !!g.f['t.electric'];
const hide = (g: Ground) => bodyOf(g.w, g.w.cultures[g.cul].kind ?? 0)?.body;
export const PAINS: Pain[] = [
  { at: 0, say: '' },
  { at: 0.1, say: 'a warning' },
  { at: 0.2, say: 'a small fine' },
  { at: 0.28, say: 'an apology in front of the whole village', if: g => !late(g) },
  { at: 0.36, say: 'a fine of twice the harm' },
  { at: 0.45, say: 'a day in the stocks', if: g => !late(g) },
  { at: 0.5, say: 'a season of unpaid work' },
  { at: 0.56, say: 'a beating', if: g => !g.f['t.medicine'] },
  { at: 0.62, say: 'a year in prison', if: g => !!g.f['t.masonry'] },
  { at: 0.68, say: 'loss of house and land' },
  { at: 0.74, say: 'payment to the family, in cattle or in years', if: g => !g.f['t.philosophy'] },
  { at: 0.8, say: 'exile', if: g => !late(g) },
  { at: 0.86, say: 'ten years in prison', if: g => !!g.f['t.universities'] },
  { at: 0.95, say: 'prison for life', if: g => !!g.f['t.enlighten'] },
  { at: 1, say: 'death' },
  // Elsewhere people have other things to lose.
  { at: 0.3, say: 'a month without speaking', if: g => !!g.w.cfg.nature },
  { at: 0.42, say: 'a year without a name', if: g => !!g.w.cfg.nature && g.f.order > 0.5 },
  {
    at: 0.47,
    say: w =>
      `sleeping outside the walls until ${w.m.nat?.moons[0]?.name ?? 'the harvest'} is ${w.m.nat?.moons.length ? 'full' : 'in'}`,
    if: g => !!g.w.cfg.nature,
  },
  { at: 0.52, say: 'having the feathers clipped', if: g => !!g.w.cfg.nature && hide(g)?.hide === 'feathers' },
  {
    at: 0.52,
    say: 'having the coat shaved off before winter',
    if: g => !!g.w.cfg.nature && hide(g)?.hide === 'fur',
  },
  { at: 0.6, say: 'having the horns filed flat', if: g => !!g.w.cfg.nature && (hide(g)?.horns ?? 0) > 0 },
  { at: 0.72, say: 'a binding on the tongue, so that no spell will come', if: g => !!g.f['t.wards'] },
  {
    at: 0.9,
    say: 'being forgotten: nobody may say that they ever lived',
    if: g => !!g.w.cfg.nature && (g.f.order > 0.6 || !!g.f['who.dead']),
  },
];
export const painOf = (w: World, k: number) => {
  const s = PAINS[k]?.say ?? '';
  return typeof s === 'string' ? s : s(w);
};
const DEATH = PAINS.findIndex(x => x.say === 'death');
/** Has this book ended the death penalty? */
const spares = (c: Code) => {
  const l = c.laws[AT.death];
  return !!l && SUBJECTS[AT.death].stances[l[0]].key === 'none';
};
/** Where the state no longer kills, every law that said so says something else. */
function spare(g: Ground, c: Code) {
  if (!spares(c)) return;
  c.laws = c.laws.map((l, k) => (l && l[1] === DEATH ? [l[0], punish(g, 1, k, c), l[2], l[3], l[4]] : l));
}
/** The nearest punishment to how grave the deed is and how hard this people is. */
function punish(g: Ground, grave: number, salt: number, c: Code): number {
  const f = g.f;
  const hard =
    0.34 * (f.order - 0.5) + 0.3 * (f.martial - 0.5) - 0.3 * (f.toler - 0.5) + 0.18 * f.unrest + 0.15 * f.mad;
  const mild =
    (f['t.enlighten'] ? 0.12 : 0) + (f['t.electric'] ? 0.1 : 0) + (f['say.peace'] || f['say.life'] ? 0.1 : 0);
  const at = clamp(
    grave * 0.86 + 0.08 + hard - mild + (hash01(g.w.cfg.seed, g.cul, salt) - 0.5) * 0.16,
    0.08,
    1,
  );
  let best = 1;
  let bd = 9;
  for (let k = 1; k < PAINS.length; k++) {
    const p = PAINS[k];
    if ((p.if && !p.if(g)) || (k === DEATH && spares(c))) continue;
    const d = Math.abs(p.at - at);
    if (d < bd) {
      bd = d;
      best = k;
    }
  }
  return best;
}

// ---- Choosing a law
const open = (s: { needs?: string; if?: (g: Ground) => boolean }, g: Ground) =>
  (!s.needs || !!g.f[`t.${s.needs}`]) && (!s.if || s.if(g));
function lawmaker(g: Ground): string {
  const { p, f } = g;
  if (!f['t.writing']) return 'custom';
  if (f['who.many']) return 'the assembly';
  if (f['who.few']) return 'the council';
  if (f['who.priests']) return 'the priests';
  if (f['who.guilds']) return 'the merchants';
  if (f['who.machines']) return 'the machine';
  return p.ruler.name;
}
/** How often each stance is found next door. A famous book of laws is copied twice as gladly. */
function nextDoor(w: World, p: Polity, s: number): { seen: number[]; who: (Polity | null)[] } {
  const seen: number[] = [];
  const who: (Polity | null)[] = [];
  let all = 0;
  for (const o of besides(w, p)) {
    const c = o.law ? w.codes![o.law] : null;
    const l = c?.laws[s];
    if (!c || !l) continue;
    const v = (c.great ? 2 : 1) * (o.cells > p.cells ? 1.3 : 1);
    all += v;
    seen[l[0]] = (seen[l[0]] ?? 0) + v;
    who[l[0]] ??= o;
  }
  return { seen: seen.map(v => v / (all || 1)), who };
}
/** What this realm would write today about one subject, or null when nothing needs to change. */
function decide(g: Ground, c: Code, k: number): Law | null {
  const s = SUBJECTS[k];
  if (!open(s, g)) return null;
  const { w, p } = g;
  const was = c.laws[k];
  const near = nextDoor(w, p, k);
  let best = -1;
  let bs = -9;
  let why = '';
  s.stances.forEach((x, i) => {
    if (!open(x, g)) return;
    const q = weigh(g, x.lean);
    const copy = (near.seen[i] ?? 0) * STATUTES.copy;
    const sum =
      q.sum +
      copy +
      hash01(w.cfg.seed, g.cul, k * 16 + i) * STATUTES.taste +
      (was && was[0] === i ? STATUTES.habit : 0);
    if (sum <= bs) return;
    bs = sum;
    best = i;
    why =
      copy > q.by * 1.5 && near.who[i] && g.f['t.writing']
        ? copied(near.who[i]!)
        : because(g, q.by > 0.1 ? q.top : '', x.lean[q.top] ?? 1);
  });
  if (best < 0 || (was && was[0] === best)) return null;
  const hurt = s.stances[best].crime ? punish(g, s.stances[best].grave ?? s.grave, k, c) : 0;
  return [best, hurt, w.year, why, lawmaker(g)];
}
/** What the laws of one book do to the realm together. */
function sumFx(c: Code): Fx {
  let x: Fx = {};
  c.laws.forEach((l, k) => {
    const f = l && SUBJECTS[k].stances[l[0]].fx;
    if (f) x = join(x, f);
  });
  const m = STATUTES.most;
  const cut = (v = 1) => clamp(v, 1 - m, 1 + m);
  return {
    reach: cut(x.reach),
    levy: cut(x.levy),
    tax: cut(x.tax),
    trade: cut(x.trade),
    rot: cut(x.rot),
    calm: clamp(x.calm ?? 0, -0.04, 0.04),
  };
}

// ---- Books
function newBook(w: World, p: Polity, from: Code | null, o: Partial<Code> = {}): Code {
  const codes = (w.codes ??= [null]);
  let id = 1;
  while (id < codes.length && codes[id]) id++;
  const c: Code = {
    id,
    pol: p.id,
    seat: 0,
    kept: '',
    y: w.year,
    laws: from ? [...from.laws] : [],
    odd: from ? [...from.odd] : [],
    fx: from ? from.fx : {},
    n: 0,
    ...(from?.great ? { great: from.great } : {}),
    ...o,
  };
  codes[id] = c;
  return c;
}
const write = (c: Code, k: number, l: Law | null) => {
  if (l) c.laws[k] = l;
  return !!l;
};
/** What must always follow from the form of rule. */
function follow(g: Ground, c: Code) {
  for (const k of ['land', 'votes']) write(c, AT[k], decide(g, c, AT[k]));
}
/** Every realm has a book from its first year, even if it is only what the old people say. */
function begin(w: World, p: Polity): Code {
  const at = w.law![p.cap];
  const from = at ? w.codes![at] : null;
  const c = newBook(w, p, from);
  p.law = c.id;
  const g = ground(w, p);
  SUBJECTS.forEach((s, k) => {
    if (!from && (s.first || hash01(w.cfg.seed, p.cul, k + 900) < 0.12)) write(c, k, decide(g, c, k));
  });
  follow(g, c);
  c.fx = sumFx(c);
  return c;
}

/** Looks at a few subjects, those without a law first. */
function legislate(g: Ground, c: Code, tries: number, most: number, tell: boolean) {
  const { w } = g;
  let made = 0;
  for (let t = 0; t < tries && made < most; t++) {
    const k = rint(w, SUBJECTS.length);
    const was = c.laws[k];
    if (was && !chance(w, 0.4)) continue;
    const l = decide(g, c, k);
    if (!l) continue;
    c.laws[k] = l;
    made++;
    if (tell) news(g, SUBJECTS[k], l, !!was);
  }
  if (!made) return;
  spare(g, c);
  c.fx = sumFx(c);
}
/** Laws that end or allow something large are heard about abroad. */
export const TURNS = new Set([
  'slavery.ended',
  'serfs.free',
  'death.none',
  'votes.adults',
  'speech.free',
  'heresy.free',
  'printing.free',
  'schools.all',
  'data.own',
  'minds.persons',
  'raising.duty',
]);
function news(g: Ground, s: Subject, l: Law, change: boolean) {
  const { w, p } = g;
  if (!s.loud || !g.f['t.writing'] || p.cells < 20) return;
  const x = s.stances[l[0]];
  const key = `${s.key}.${x.key}`;
  const first = TURNS.has(key) && !w.firsts[`law.${key}`];
  if (first) w.firsts[`law.${key}`] = w.year;
  if (!first && (!change || p.cells < 60)) return;
  const say = `${x.say[0].toLowerCase()}${x.say.slice(1)}`;
  const name = s.name.toLowerCase();
  ev(
    w,
    'state',
    first ? 2 : 1,
    `${
      first
        ? fresh(w, [
            `${P(p)} is the first realm to change its law on ${name}: ${say}`,
            `No one has written this down before ${P(p)} does. On ${name}: ${say}`,
          ])
        : fresh(w, [
            `${P(p)} has a new law on ${name}: ${say}`,
            `The law on ${name} changes in ${P(p)}: ${say}`,
            `Criers in ${P(p)} read out the new rule on ${name}: ${say}`,
          ])
    }. The reason: ${l[3]}`,
    p.cap,
  );
}

// ---- Great books of law
function greatBook(g: Ground, c: Code) {
  const { w, p, f } = g;
  if (
    !f['t.law'] ||
    p.cells < 12 ||
    p.wars ||
    p.legit < 0.45 ||
    (c.great && c.great.y >= p.born && w.year - c.great.y < 160) ||
    !chance(w, STATUTES.great * clamp(p.ruler.stew * 1.8 - 0.8) * (0.5 + f.order) * (f.fresh ? 3 : 1))
  ) {
    return;
  }
  SUBJECTS.forEach((_, k) => {
    if (!c.laws[k] || chance(w, 0.5)) write(c, k, decide(g, c, k));
  });
  spare(g, c);
  const n = c.laws.filter(Boolean).length + c.odd.length;
  const name = bookName(g, n);
  c.great = { name, y: w.year, by: p.ruler.name, n };
  c.fx = sumFx(c);
  p.legit = clamp(p.legit + 0.07);
  mend(w, p, 0.2);
  p.ruler.deeds.push(`wrote ${name}`);
  const first = !w.firsts.greatcode;
  w.firsts.greatcode ||= w.year;
  const hung = SUBJECTS.findIndex(
    (s, k) =>
      c.laws[k] && (c.laws[k] as Law)[2] === w.year && s.deed && s.stances[(c.laws[k] as Law)[0]].crime,
  );
  const l = hung >= 0 ? (c.laws[hung] as Law) : null;
  ev(
    w,
    'state',
    first || p.cells > 50 ? 2 : 1,
    `${fresh(w, [
      `${p.ruler.name} has every law of ${P(p)} written in one place: ${name}${name.includes(String(n)) ? '' : `, ${n} laws long`}`,
      `${p.ruler.name} finishes ${name} and orders all ${n} laws to be read aloud in every market of ${P(p)}`,
      `For the first time the judges of ${P(p)} all have the same book. They call it ${name}, by order of ${p.ruler.name}`,
    ])}${l ? `. ${SUBJECTS[hung].deed![0].toUpperCase()}${SUBJECTS[hung].deed!.slice(1)} now means ${painOf(w, l[1])}` : ''}`,
    p.cap,
  );
}
function bookName(g: Ground, n: number): string {
  const { w, p } = g;
  const wall = g.f['t.masonry'] ? 'Stones' : 'Boards';
  const plain = [
    `the ${p.adj} Code`,
    `the Code of ${p.ruler.name}`,
    `the ${n} Laws`,
    `the ${p.stem} ${wall}`,
  ];
  const nat = w.m.nat;
  if (!w.cfg.nature || !nat) return pick(w, plain);
  const b = nat.beasts.filter(
    x => !x.died && !x.monster && x.folk === undefined && x.biomes.includes(w.m.biome[p.cap]),
  );
  return pick(w, [
    ...plain.slice(1),
    `the ${n} Knots`,
    `the Book of ${w.religions[p.rel].god}`,
    ...(nat.moons.length ? [`the Laws of ${nat.moons[0].name}`] : []),
    ...(b.length ? [`the ${pick(w, b).name} Skin`] : []),
  ]);
}

// ---- Where a law runs
/** How freely provinces go their own way under each answer to the third question. */
const LOOSE = { unitary: 0, empire: 0.12, commonwealth: 0.5, federation: 0.6, confederation: 0.75 };
/** Goes over the land of a realm: strange books become the realm's own copies, and old ones may be replaced. */
function bounds(w: World, p: Polity) {
  const cs = cellsOf(p.id);
  const main = w.codes![p.law!]!;
  const law = w.law!;
  const loose = LOOSE[p.rule?.parts ?? 'unitary'];
  const count = new Map<number, number>();
  const moved = new Map<number, number>();
  for (const i of cs) {
    let l = law[i];
    const c = l ? w.codes![l] : null;
    if (!c) l = main.id;
    else if (c.pol !== p.id) {
      let to = moved.get(l);
      if (to === undefined) {
        to = adopted(w, p, c);
        moved.set(l, to);
      }
      l = to;
    }
    law[i] = l;
    count.set(l, (count.get(l) ?? 0) + 1);
  }
  for (const [id, n] of count) {
    const c = w.codes![id]!;
    c.n = n;
    if (id === main.id) continue;
    // Judges are sent out where the state is strong and does not care for local custom.
    const small = n < 4;
    if (
      small ||
      chance(w, (0.22 - loose * 0.3) * (0.4 + p.legit) * (has(p.k0, p.k1, TK.printing) ? 1.4 : 1))
    ) {
      replace(w, p, c, main, cs);
    }
  }
  if (chance(w, loose) && cs.length > 24) province(w, p, main, cs, count.size);
}
/** Land has been taken, and the people there go on as before. */
function adopted(w: World, p: Polity, c: Code): number {
  const o = w.pol[c.pol];
  const mine = w.codes!.find(
    x => x && x.pol === p.id && x.id !== p.law && x.kept && x.kept === (c.kept || o.name) && x.y === c.y,
  );
  if (mine) return mine.id;
  if (c.pol === p.parent && !c.seat && p.law) return p.law;
  const seat = c.seat || w.city[o.cap] || 0;
  return newBook(w, p, c, { kept: c.kept || o.name, seat, y: c.y }).id;
}
function replace(w: World, p: Polity, c: Code, main: Code, cs: Int32Array) {
  let at = -1;
  for (const i of cs) {
    if (w.law![i] !== c.id) continue;
    w.law![i] = main.id;
    if (at < 0 || w.pop[i] > w.pop[at]) at = i;
  }
  main.n += c.n;
  if (c.n < 45 || !c.kept || at < 0 || c.kept === p.name) return;
  const differ = SUBJECTS.map((_, x) => x).filter(x => {
    const s = SUBJECTS[x];
    const a = c.laws[x];
    const b = main.laws[x];
    return !!s.deed && !!a && !!b && !!s.stances[a[0]].crime !== !!s.stances[b[0]].crime;
  });
  const k = differ.length ? pick(w, differ) : -1;
  const now = k >= 0 && SUBJECTS[k].stances[(main.laws[k] as Law)[0]].crime;
  const deed = k >= 0 ? SUBJECTS[k].deed! : '';
  ev(
    w,
    'state',
    1,
    `${fresh(w, [
      `Judges from ${P(p)} arrive in the lands that had kept the old law of ${the(c.kept)}`,
      `${P(p)} sends its own book of laws to the lands that still lived by the law of ${the(c.kept)}`,
      `The old law of ${the(c.kept)} is read out for the last time. Those lands now live by the law of ${P(p)}`,
    ])}${deed ? `. From today ${deed} is ${now ? 'a crime there' : 'no crime there'}` : ''}`,
    at,
  );
}
/** A town far from the capital writes its own book, starting from the one it knows. */
function province(w: World, p: Polity, main: Code, cs: Int32Array, have: number) {
  if (have > Math.min(8, 2 + cs.length / 26)) return;
  const m = w.m;
  const towns = [...cs].filter(i => w.city[i] && i !== p.cap && w.law![i] === main.id && w.dist[i] > 3);
  if (!towns.length) return;
  const at = pick(w, towns);
  const near = (a: number, b: number) => apart(m, a, b);
  const land = [...cs].filter(i => w.law![i] === main.id && near(i, at) < 56 && near(i, at) < near(i, p.cap));
  if (land.length < 5) return;
  const c = newBook(w, p, main, { seat: w.city[at], n: land.length });
  delete c.great;
  for (const i of land) w.law![i] = c.id;
  main.n -= land.length;
  const g = ground(w, p, at);
  // The people of the place have their say about the things people always have a say about.
  for (let k = 0; k < SUBJECTS.length; k++) if (c.laws[k] && chance(w, 0.4)) write(c, k, decide(g, c, k));
  spare(g, c);
  c.fx = sumFx(c);
}
/** Books nobody lives under any more are thrown away, and their number is used again. */
function tidy(w: World) {
  const used = new Set<number>();
  for (const i of w.m.landCells) used.add(w.law![i]);
  for (const id of w.alive) if (w.pol[id].law) used.add(w.pol[id].law!);
  for (let k = 1; k < w.codes!.length; k++) if (!used.has(k)) w.codes![k] = null;
}

/** One year of lawmaking. */
export function statutes(w: World) {
  w.law ??= new Uint16Array(w.m.n);
  w.codes ??= [null];
  for (const id of w.alive) {
    const p = w.pol[id];
    const own = p.law ? w.codes[p.law] : null;
    const c = own ?? begin(w, p);
    if (p.newLaw) {
      // A new government opens the old book on its first day.
      const g = ground(w, p);
      g.f.fresh = 1;
      follow(g, c);
      legislate(g, c, 30, 9, true);
      delete p.newLaw;
    }
    if (!own || (w.year + id) % STATUTES.bounds === 0) bounds(w, p);
    if ((w.year + id) % STATUTES.look) continue;
    const g = ground(w, p);
    follow(g, c);
    legislate(g, c, 8, g.f['t.law'] ? 2 : 1, true);
    greatBook(g, c);
    if (w.cfg.nature && c.odd.length < 7 && chance(w, 0.12)) oddity(g, c);
    local(w, p, c);
  }
  if (w.year % 50 === 0) tidy(w);
}
function oddity(g: Ground, c: Code) {
  const { w } = g;
  const taken = (s: string) => w.codes!.some(x => x?.odd.some(o => o.say === s));
  const d = oddLaw(g, taken);
  if (d) {
    c.odd = [
      ...c.odd,
      { say: d[0], why: d[1], y: w.year, by: lawmaker(g), punish: punish(g, d[2], c.odd.length + 70, c) },
    ];
  }
}
/** One of the provinces with a book of its own changes something. */
function local(w: World, p: Polity, main: Code) {
  if (!chance(w, 0.5)) return;
  const own = w.codes!.filter(
    c => c && c.pol === p.id && c.id !== main.id && c.seat && w.cities[c.seat] && !w.cities[c.seat].dead,
  );
  if (!own.length) return;
  const c = pick(w, own)!;
  const at = w.cities[c.seat].cell;
  if (w.own[at] !== p.id) return;
  const g = ground(w, p, at);
  follow(g, c);
  legislate(g, c, 5, 1, false);
}

// ---- For other systems
/**
 * Changes one law for a reason of its own, outside the usual weighing: to the stance `to`, or where that is empty to a
 * punishment that is heavier or lighter by about `by`. Says whether anything changed.
 */
export function amend(w: World, p: Polity, c: Code, subject: string, to: string, by: number, why: string): boolean {
  const k = AT[subject];
  const was = c.laws[k];
  if (!was) return false;
  const g = ground(w, p);
  const s = SUBJECTS[k];
  let law: Law | null = null;
  if (to) {
    const i = s.stances.findIndex(x => x.key === to);
    if (i === was[0] || !open(s.stances[i], g)) return false;
    law = [i, s.stances[i].crime ? punish(g, s.stances[i].grave ?? s.grave, k, c) : 0, w.year, why, lawmaker(g)];
  } else {
    const at = PAINS[was[1]].at;
    let bd = 9;
    PAINS.forEach((x, i) => {
      if (!i || (x.if && !x.if(g)) || (i === DEATH && spares(c)) || (x.at - at) * by <= 0) return;
      const d = Math.abs(x.at - at - by);
      if (d >= bd) return;
      bd = d;
      law = [was[0], i, w.year, why, lawmaker(g)];
    });
  }
  if (!law) return false;
  c.laws[k] = law;
  spare(g, c);
  c.fx = sumFx(c);
  return true;
}
export const codeAt = (w: World, i: number): Code | null => {
  const c = w.law?.[i] ? w.codes?.[w.law[i]] : null;
  if (c) return c;
  const o = w.own[i];
  return o && w.pol[o].law ? (w.codes?.[w.pol[o].law!] ?? null) : null;
};
export const codeOf = (w: World, p: Polity): Code | null => (p.law ? (w.codes?.[p.law] ?? null) : null);
/** What a realm's law says about a subject: the key of its stance, or '' where there is no law. */
export function stanceOf(w: World, p: Polity, subject: string): string {
  const k = AT[subject];
  const l = codeOf(w, p)?.laws[k];
  return l ? SUBJECTS[k].stances[l[0]].key : '';
}
/** Where a book of laws belongs, in words. */
export const placeOf = (w: World, c: Code) =>
  c.seat && w.cities[c.seat] ? V(w.cities[c.seat]) : P(w.pol[c.pol]);
