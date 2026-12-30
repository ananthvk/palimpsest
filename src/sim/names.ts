// What countries are called, at home and abroad. A people names a foreign country when it first has to talk about it,
// after whatever it can see from where it stands: who lives there, which river, which goods, which old war. Once many
// peoples deal with a country, the letters settle on one word, and it is the word of whoever carries the trade.
//
// None of this draws on the world's luck, so worlds without a nature of their own keep their exact history. In those
// worlds the names are kept but nothing is announced.
import { eastOf } from './around';
import { isReal, outdated, realAdjective, realmName } from './real';
import { P, C, V, ev, fresh, know, the } from './core';
import { landName } from './language';
import { bend, compound, countryName, habit, knows, say, type Idea, type Source } from './naming';
import { monarchic, rename } from './realm';
import { hash, hash01 } from './rng';
import { TK, has } from './tech';
import { R } from './kinds';
import { adjective } from './language';
import type { City, Gov, Polity, World } from './types';

/** The numbers that steer naming, in one place. */
export const NAMES = {
  /** A realm looks around for names this often, in years. */ every: 8,
  /** Most names a country can have abroad at once. */ most: 7,
  /** Peoples who must have a name for a country before the letters settle on one. */ voices: 3,
  /** Trade routes in the world before one tongue leads. */ routes: 10,
  /** How far a new tongue must be ahead before the letters change over. */ lead: 1.4,
  /** Chance at each look that a realm complains about an insult. */ complain: 0.09,
  /** Chance that a revolution also takes the name down. */ renames: 0.45,
};
/** One people's name for a country. */
export interface Called {
  /** The people who say it, and the realm through which they first met. */ by: number;
  from: number;
  n: string;
  how: Source;
  y: number;
  /** What it means, and why they call it that. */ means: string;
  why: string;
  /** The year it was dropped. */ to?: number;
  asked?: number;
}
/** The name used in letters between countries. */
export interface Agreed {
  n: string;
  by: number;
  y: number;
  why: string;
  past: { n: string; by: number; y: number; to: number }[];
}
export interface Style {
  n: string;
  stem: string;
  gov: Gov;
  y: number;
}
export interface RealmNames {
  /** What its own name means. */ means: string;
  styles: Style[];
  called: Called[];
  agreed?: Agreed;
}
/** The tongue that trade is written in. */
export interface TradeTongue {
  c: number;
  y: number;
  past: { c: number; y: number; to: number }[];
}

export function names(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    const n = (p.names ??= { means: ownMeaning(w, p), styles: [], called: [] });
    const last = n.styles[n.styles.length - 1];
    if (!last || last.n !== p.name) restyle(w, p, n, last);
    if ((w.year + id) % NAMES.every === 0) {
      neighboursName(w, p, n);
      complain(w, p, n);
      settleOn(w, p, n);
    }
  }
  if (w.year % 10 === 7) leadTongue(w);
}
/** Rolls that depend on who and when, and not on the world's luck. */
const roll = (w: World, a: number, b: number, salt: number) => hash01(hash(w.cfg.seed, salt), a, b);
/** Worlds with no nature of their own are kept bit for bit, so there the names change without a word. */
const speaks = (w: World) => !!w.cfg.nature;

function ownMeaning(w: World, p: Polity): string {
  if (isReal(w)) return '';
  const cu = w.cultures[p.cul];
  const seat = w.cities[w.city[p.cap]];
  const colony = w.colonies.find(c => c.name === p.stem);
  if (p.how.startsWith('Restored')) return 'The old name, brought back';
  if (colony) return `The name ${colony.founder} gave the landing place`;
  if (seat && p.stem === seat.name) {
    return seat.gloss ? `“${seat.gloss}”, after its first city` : `After its first city, ${V(seat)}`;
  }
  const from = (stem: string) =>
    p.stem === landName(w.langs, cu.lang, stem) || p.stem === countryName(w.langs, cu.lang, stem);
  if (from(cu.name)) return `Land of the ${C(cu)}`;
  if (seat && from(seat.name)) return `The land around ${V(seat)}`;
  const town = w.cities.find(c => c && c.name === p.stem);
  return town ? `After the city of ${V(town)}` : 'An old word. No one remembers what it first meant';
}

/** The realm has a new name or title. A revolution may go further and take the old name down with the statues. */
function restyle(w: World, p: Polity, n: RealmNames, last?: Style) {
  const fell = last && monarchic(last.gov) && !monarchic(p.gov) && !isReal(w) && !w.cfg.fiction;
  if (fell && speaks(w) && last.stem === p.stem && roll(w, p.id, w.year, 71) < NAMES.renames) {
    const cu = w.cultures[p.cul];
    const fromPeople = countryName(w.langs, cu.lang, cu.name);
    const fresher = compound(w.langs, cu.lang, say(w.langs, cu.lang, 'new'), say(w.langs, cu.lang, 'land'));
    const stem = [fromPeople, fresher].find(
      s => s !== p.stem && !w.alive.some(q => w.pol[q].stem === s || w.pol[q].name === s),
    );
    if (stem) {
      const old = the(p.name);
      p.stem = stem;
      p.adj = adjective(stem);
      rename(w, p);
      n.means = stem === fromPeople ? `Land of the ${C(cu)}` : '“New land”, chosen after the revolution';
      ev(
        w,
        'state',
        p.cells > 80 ? 2 : 1,
        fresh(w, [
          `The old name belonged to the crown, so ${old} becomes ${P(p)}. Every map is out of date by lunch`,
          `The new rulers of ${old} vote on a new name, and ${P(p)} wins. Second place is not published`,
          `Masons take the old name off the gates. What was ${old} is ${P(p)} now`,
          `In the week after the revolution ${old} is renamed ${P(p)}. The coins will take longer`,
        ]).replace(/ The coins will take longer$/, s => (know(w, p.cap, TK.coinage) ? s : '')),
        p.cap,
      );
    }
  }
  if (isReal(w) && last) renew(w, p);
  n.styles.push({ n: p.name, stem: p.stem, gov: p.gov, y: last ? w.year : p.born });
  if (n.styles.length > 12) n.styles.splice(1, 1);
}

/** On the real Earth, a country whose name belongs to an older time takes a newer one when its order changes. */
function renew(w: World, p: Polity) {
  const stem = outdated(w, p) ? realmName(w, p.cap, p.cul) : undefined;
  if (!stem) return;
  const old = the(p.name);
  p.stem = stem;
  p.adj = realAdjective(w, stem) ?? adjective(stem);
  rename(w, p);
  ev(w, 'state', p.cells > 80 ? 2 : 1, `From this year ${old} is called ${P(p)}`, p.cap);
}

/** Peoples across a border, or at the far end of a trade route, need something to call it. */
function neighboursName(w: World, p: Polity, n: RealmNames) {
  if (n.called.filter(c => !c.to).length >= NAMES.most) return;
  const meet = (q: Polity) => {
    if (q.died || q.cul === p.cul || q.cells < 4) return false;
    if (n.called.some(c => c.by === q.cul && !c.to)) return false;
    const name = foreignName(w, p, q);
    if (name) n.called.push(name);
    return !!name;
  };
  for (const [id] of p.relto) if (meet(w.pol[id])) return;
  for (const r of w.routes) {
    const a = w.own[w.cities[r.a].cell];
    const b = w.own[w.cities[r.b].cell];
    if (a !== b && a && b && (a === p.id || b === p.id) && meet(w.pol[a === p.id ? b : a])) return;
  }
}
const GOODS: Partial<Record<number, Idea>> = {
  [R.Copper]: 'copper',
  [R.Iron]: 'iron',
  [R.Gold]: 'gold',
  [R.Silver]: 'silver',
  [R.Horses]: 'horse',
  [R.Salt]: 'salt',
  [R.Spice]: 'spice',
  [R.Dyes]: 'cloth',
  [R.Gems]: 'gem',
  [R.Marble]: 'marble',
  [R.Furs]: 'fur',
  [R.Wine]: 'wine',
  [R.Coal]: 'coal',
  [R.Oil]: 'oil',
  [R.Fish]: 'fish',
};
/** What to call people one has fought. The second line is what it means. */
const INSULTS: [Idea, string][] = [
  ['liar', 'Land of liars'],
  ['mumbler', 'Land of mumblers'],
  ['thief', 'Land of thieves'],
  ['smoke', 'Land of smoke'],
  ['late', 'Land of the late'],
  ['debt', 'Land of unpaid debts'],
  ['hungry', 'The hungry land'],
];
const WAYS: [Idea, string][] = [
  ['sunrise', 'Land of the sunrise'],
  ['south', 'The southern land'],
  ['sunset', 'Land of the sunset'],
  ['north', 'The northern land'],
];
interface Option {
  how: Source;
  n: string;
  means: string;
  why: string;
  weight: number;
}
/** What the people of realm `q` would call realm `p`, given what they know of it today. */
export function foreignName(w: World, p: Polity, q: Polity): Called | null {
  if (isReal(w)) return null;
  const L = w.langs;
  const lang = w.cultures[q.cul].lang;
  const taste = habit(L, lang).taste;
  const options: Option[] = [];
  const offer = (how: Source, stem: string, means: string, why: string, weight: number, whole = false) =>
    options.push({ how, n: whole ? stem : countryName(L, lang, stem), means, why, weight });
  const idea = (x: Idea) => say(L, lang, x);

  const them = w.cultures[p.cul];
  if (!p.stem.startsWith(them.name.slice(0, 3))) {
    offer('people', bend(L, lang, them.name), `Land of the ${C(them)}`, 'after the people who rule it', 1.1);
  }
  if (w.m.flux[p.cap] > 14) {
    offer('river', idea('river'), 'River land', 'because its capital stands on a river', 1);
  }
  const founder = (p.reigns[0]?.name ?? p.ruler.name).split(' ')[0];
  if (w.year - p.born < 90) {
    offer('founder', bend(L, lang, founder), `Land of ${founder}`, 'after its first ruler', 0.8);
  }
  const dx = eastOf(w.m, p.cap, q.cap);
  const dy = w.m.sy[p.cap] - w.m.sy[q.cap];
  const wide =
    Math.abs(dx) > Math.abs(dy) ? Math.abs(dx) / (Math.abs(dy) + 1) : Math.abs(dy) / (Math.abs(dx) + 1);
  if (wide > 1.6) {
    const [x, means] = WAYS[Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3];
    offer('way', idea(x), means, `as seen from ${seatOf(w, q)}`, 1);
  }
  for (let r = 1; r < 16; r++) {
    const g = GOODS[r];
    if (!g || !((p.goods >> r) & 1) || (q.goods >> r) & 1) continue;
    const word = (w.m.nat?.goods[r] ?? g).toLowerCase();
    offer('goods', idea(g), `Land of ${word}`, `because it has ${word} and they had none`, 0.75);
    break;
  }
  const war = w.wars.findLast(
    x => x && ((x.a.includes(p.id) && x.d.includes(q.id)) || (x.a.includes(q.id) && x.d.includes(p.id))),
  );
  const rel = q.relto.get(p.id);
  if (war && rel && (rel.gr > 0.3 || rel.op < -0.35)) {
    const [x, means] = INSULTS[hash(w.cfg.seed, p.id, q.cul) % INSULTS.length];
    offer('insult', idea(x), means, `since the ${war.name.replace(/^The /, '')} of year ${war.from}`, 1.5);
  }
  const own = bend(L, lang, p.stem);
  offer(
    'sound',
    own,
    own === p.stem ? 'Its own name' : 'Its own name, as well as they can say it',
    'who asked, and were told',
    0.72,
    true,
  );
  const [describe, thing] = seatGloss(w, p);
  if (describe && thing) {
    const means = `“${describe} ${thing}”`;
    offer(
      'meaning',
      compound(L, lang, idea(describe), idea(thing)),
      means,
      'who translated its own name',
      1.1,
      true,
    );
  }
  const ghost = w.pol[p.parent];
  if (
    ghost?.died &&
    w.cultures[q.cul].born < ghost.died &&
    ghost.stem !== p.stem &&
    ghost.cul !== q.cul &&
    ghost.peak > 25
  ) {
    offer(
      'ghost',
      bend(L, lang, ghost.stem),
      `The name of ${P(ghost)}`,
      'because that realm ruled there before and they never changed the word',
      1.2,
      true,
    );
  }
  const taken = (s: string) =>
    w.alive.some(o => o !== p.id && w.pol[o].names?.called.some(c => c.by === q.cul && !c.to && c.n === s));
  const best = options
    .filter(o => o.n.length > 2 && !taken(o.n))
    .map((o, k) => ({ o, s: o.weight * taste[o.how] * (0.55 + roll(w, p.id * 64 + k, q.cul, 72)) }))
    .sort((a, b) => b.s - a.s)[0]?.o;
  return best
    ? { by: q.cul, from: q.id, n: best.n, how: best.how, y: w.year, means: best.means, why: best.why }
    : null;
}
const seatOf = (w: World, p: Polity) => (w.city[p.cap] ? V(w.cities[w.city[p.cap]]) : 'their capital');
/** If the realm is named after a city whose name can be understood, its two parts. */
function seatGloss(w: World, p: Polity): [Idea, Idea] | [] {
  const c = w.cities.find(t => t && t.name === p.stem);
  return c ? glossParts(c) : [];
}
export function glossParts(c: City): [Idea, Idea] | [] {
  const [a, b] = c.gloss.split(' ');
  if (b === 'town' && knows(a)) return [a, 'city'];
  return a && b && knows(a) && knows(b) ? [a, b] : [];
}

/** Being called a liar on every map gets tiring. Whether it helps to say so depends on who is asking. */
function complain(w: World, p: Polity, n: RealmNames) {
  const c = n.called.find(x => x.how === 'insult' && !x.to);
  if (!c || (c.asked && w.year - c.asked < 60) || w.year - c.y < 25 || !has(p.k0, p.k1, TK.writing)) return;
  const q = w.alive.map(i => w.pol[i]).find(x => x.cul === c.by && p.relto.has(x.id));
  if (!q || p.wars || q.wars || roll(w, p.id, w.year, 73) > NAMES.complain) return;
  c.asked = w.year;
  const kind = (p.relto.get(q.id)!.op + (q.relto.get(p.id)?.op ?? 0)) / 2;
  const old = `${c.n}, which means “${c.means.toLowerCase()}”`;
  if (kind > -0.02 || p.mil > q.mil * 1.6) {
    c.to = w.year;
    const lang = w.cultures[c.by].lang;
    const own = bend(w.langs, lang, p.stem);
    n.called.push({
      ...c,
      n: own,
      how: 'sound',
      y: w.year,
      to: undefined,
      asked: undefined,
      means: own === p.stem ? 'Its own name' : 'Its own name, as well as they can say it',
      why: `after ${the(p.name)} asked them to stop saying ${c.n}`,
    });
    if (speaks(w)) {
      ev(
        w,
        'state',
        1,
        fresh(w, [
          `${P(p)} asks ${P(q)} to stop calling it ${old}. The answer is polite, and the new maps say ${own}`,
          `For ${w.year - c.y} years ${P(q)} has called ${P(p)} ${old}. An ambassador finally explains the problem. It is ${own} from now on`,
          `${P(q)} drops the word ${old}. ${P(p)} had asked, and it had ${kind > -0.02 ? 'been a good neighbour' : 'a large army'}`,
        ]),
        p.cap,
      );
    }
  } else if (speaks(w)) {
    ev(
      w,
      'state',
      1,
      fresh(w, [
        `${P(p)} asks ${P(q)} to stop calling it ${old}. ${P(q)} says it is only a word, and prints it larger`,
        `${P(q)} still calls ${P(p)} ${old}. A letter of protest is returned with the spelling corrected`,
        `The envoys of ${P(p)} walk out of a feast when ${P(q)} announces them as the guests from ${c.n}. Everyone knows what it means`,
      ]).replace('prints it', know(w, q.cap, TK.printing) ? 'prints it' : 'writes it'),
      p.cap,
    );
  }
}

/** Whoever carries the trade writes the letters. */
function leadTongue(w: World) {
  if (w.routes.length < NAMES.routes || !w.firsts.law) return;
  const by = new Map<number, number>();
  for (const c of w.cities) {
    if (!c || c.dead || !w.own[c.cell]) continue;
    const cu = w.pol[w.own[c.cell]].cul;
    by.set(cu, (by.get(cu) ?? 0) + c.trade);
  }
  let top = 0;
  for (const [c, v] of by) if (v > (by.get(top) ?? 0)) top = c;
  const t = w.tongue;
  if (!top || t?.c === top) return;
  if (t && (by.get(top) ?? 0) < (by.get(t.c) ?? 0) * NAMES.lead) return;
  w.tongue = { c: top, y: w.year, past: t ? [...t.past, { c: t.c, y: t.y, to: w.year }].slice(-8) : [] };
  if (!speaks(w)) return;
  const now = C(w.cultures[top]);
  const was = t ? C(w.cultures[t.c]) : '';
  ev(
    w,
    'trade',
    t && w.year - t.y < 150 ? 1 : 2,
    t
      ? fresh(w, [
          `Merchants give up writing in the tongue of the ${was} and learn that of the ${now}, who have the ships and the money. Countries will find they have new names`,
          `A contract in the words of the ${was} is refused for the first time. The markets speak ${now} now, and so will the maps`,
          `The ${now} carry more than anyone else, and stop answering letters in the tongue of the ${was}`,
        ]).replace(
          'the ships and the money',
          know(w, w.cultures[top].home, TK.coinage) ? 'the ships and the money' : 'the goods',
        )
      : fresh(w, [
          `Traders from everywhere now haggle in the tongue of the ${now}. It is not anyone else's favourite, but the prices are in it`,
          `So much trade runs through the ${now} that strangers use their tongue to talk to each other. Their names for places come with it`,
        ]),
    w.cultures[top].home,
  );
}
/** One word for the letters, once enough peoples write to each other about this place. */
function settleOn(w: World, p: Polity, n: RealmNames) {
  const t = w.tongue;
  if (!t || p.cells < 8 || n.called.filter(c => !c.to).length < NAMES.voices) return;
  const theirs = n.called.find(c => c.by === t.c && !c.to);
  if (p.cul !== t.c && !theirs) return;
  const word = theirs && p.cul !== t.c ? theirs.n : p.stem;
  const a = n.agreed;
  if (a && a.n === word && a.by === t.c) return;
  // A word in use is not given up the same year. The clerks have to die first.
  if (a && a.by !== t.c && w.year - t.y < 25) return;
  const lead = C(w.cultures[t.c]);
  const why = !a
    ? `The ${lead} carry most of the trade, so the letters use their word`
    : a.by !== t.c
      ? `The trade passed from the ${C(w.cultures[a.by])} to the ${lead}, and the word with it`
      : p.cul === t.c
        ? 'It changed its own name, and it leads the trade, so everyone followed'
        : `The ${lead} changed their word, and everyone else copied it`;
  n.agreed = {
    n: word,
    by: t.c,
    y: w.year,
    why,
    past: a ? [...a.past, { n: a.n, by: a.by, y: a.y, to: w.year }].slice(-6) : [],
  };
}
