// Temple and throne. A faith that likes order ends up with one person at the top, who has a seat, a purse and opinions.
// Every ruler who keeps that faith has to live with them. Who bends depends on land, on faith and on how firm the crown sits.
import { PHRASE } from './words/phrases';
import { chance, pick, wpick } from './rng';
import { clamp } from './dmath';
import { F, P, V, the, cellsOf, ev, forget, fresh, holder, woven } from './core';
import { TECHS, TK, has } from './tech';
import { cap as upperFirst, wordFor, type Concept } from './language';
import { INTRIGUE, loud, mortal, note, person, wrong, type Person } from './nobles';
import { monarchic, relOf } from './realm';
import { foundFaith } from './land';
import { war } from './war';
import { council } from './councils';
import type { City, Polity, Religion, World } from './types';

export interface Temple {
  /** Share of the realm's income that comes from land the temples own. */ land: number;
  /** Above zero the throne rules the temple, below zero the temple rules the throne. */ grip: number;
  /** Each as it was before, one bent to the other by law, or kept apart by law. */ mode:
    'old' | 'state' | 'apart';
  since?: number;
  /** The ruler who was crowned by the head of the faith, by the year they came to power. */ crowned?: number;
  cursed?: { y: number; s: string };
  /** What the throne last did to the temple. */ hurt?: { y: number; s: string };
  /** Share of people who keep the faith of the court, and the two strengths behind `grip`. */ share?: number;
  throne?: number;
  altar?: number;
}
export interface See {
  rel: number;
  /** What the head is called in the tongue of the faith, and what that means. */ title: string;
  gloss: string;
  head: Person;
  from: number;
  how: string;
  at: number;
  born: number;
  past: { name: string; from: number; to: number; how: string; at: string }[];
  /** Another one, named by a ruler who did not like the first. */ anti?: {
    name: string;
    by: number;
    from: number;
    at: number;
  };
  captive?: { by: number; from: number };
  log: [number, string][];
}

export const seeOf = (w: World, rel: number): See | undefined => w.sees?.[rel];
export const headName = (s: See) => `${s.title} ${s.head.name}`;
const townAt = (w: World, i: number): City | undefined => w.cities[w.city[i]];

// The head ----------------------------------------------------------------------------------------------------------

/** What a faith calls the one at its top follows from what it teaches. */
const TITLES: [RegExp, string, Concept][] = [
  [/debt/, 'Keeper of the Debt', 'gold'],
  [/Wealth/, 'Weigher of Gold', 'gold'],
  [/Fire/, 'Keeper of the Fire', 'fire'],
  [/rivers/, 'Listener at the River', 'river'],
  [/Images/, 'Keeper of the Bare Wall', 'stone'],
  [/silent/, 'Keeper of the Ninth Day', 'moon'],
  [/stars/, 'Reader of the Stars', 'star'],
  [/Bread/, 'First at the Table', 'grain'],
  [/ended twice/, 'Watcher for the Third End', 'sun'],
];
function titled(w: World, r: Religion): { title: string; gloss: string } {
  const lang = w.cultures[r.cul].lang;
  const hit = TITLES.find(([q]) => r.tenets.some(t => q.test(t)));
  const [gloss, concept] = hit ? [hit[1], hit[2]] : [`Voice of ${r.god}`, 'god' as Concept];
  return { title: upperFirst(wordFor(w.langs, lang, concept)), gloss };
}
const ROMAN = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
function nextHead(w: World, s: See, how: string) {
  const at = townAt(w, s.at);
  const h = person(w, w.cul[s.at] || w.religions[s.rel].cul, 46 + Math.floor(20 * w.religions[s.rel].hier));
  const base = h.name;
  const n = s.past.filter(x => x.name === base || x.name.startsWith(`${base} `)).length + 1;
  h.name = `${base}${ROMAN[n] ?? ` ${n}`}`;
  s.head = h;
  s.from = w.year;
  s.how = how;
  void at;
}
function close(w: World, s: See, how: string) {
  note(
    s.past,
    { name: s.head.name, from: s.from, to: w.year, how, at: townAt(w, s.at)?.name ?? 'the road' },
    60,
  );
}
const say = (w: World, s: See, i: number, line: string, at = s.at) => {
  note(s.log, [w.year, line]);
  ev(w, 'faith', i, line, at);
};
/** Louder for a faith that many keep. */
const wide = (w: World, r: Religion, big: number) =>
  r.cells > 600 ? big : r.cells > 260 ? Math.min(1, big) : 0;

function raiseSee(w: World, r: Religion) {
  const mine = w.cities.filter(t => t && !t.dead && w.rel[t.cell] === r.id && w.own[t.cell]);
  const home = mine.find(t => t.cell === r.holy) ?? mine.sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  if (!home || home.pop < 3) return;
  const s: See = {
    rel: r.id,
    ...titled(w, r),
    head: person(w, r.cul, 50),
    from: w.year,
    how: PHRASE.oldestTemples,
    at: home.cell,
    born: w.year,
    past: [],
    log: [],
  };
  (w.sees ??= [])[r.id] = s;
  say(
    w,
    s,
    wide(w, r, 1),
    fresh(w, [
      `${F(r)} has grown too large to agree by letter. In ${V(home)} it chooses one head, the ${s.title}, which means ${s.gloss}. ${s.head.name} is the first`,
      `The temples of ${F(r)} meet in ${V(home)} and give one of their own the last word. ${s.head.name} will be called the ${s.title}, the ${s.gloss}`,
    ]),
  );
}

// Throne against altar, realm by realm ------------------------------------------------------------------------------

interface Hall {
  w: World;
  p: Polity;
  t: Temple;
  r: Religion;
  s: See;
}
const court = (h: Hall, big: number, line: string) => {
  const c = h.w.courts![h.p.id];
  note(c.log, [h.w.year, line]);
  note(h.s.log, [h.w.year, line]);
  ev(h.w, 'faith', loud(h.p, big), line, h.p.cap);
};
function measure(w: World, p: Polity, t: Temple, r: Religion, s?: See) {
  let share = 0;
  for (const i of cellsOf(p.id)) if (w.rel[i] === p.rel) share += w.pop[i];
  t.share = clamp(share / (p.pop + 0.01));
  const grow = r.folk ? -0.002 : t.share * (0.001 + 0.005 * r.hier);
  t.land = clamp(t.land + (t.mode === 'apart' ? -0.004 : grow), 0, 0.35);
  // Land that pays the temple does not pay the crown, unless the crown owns the temple.
  p.gold += p.income * t.land * (t.mode === 'state' ? 0.12 : -0.12);
  t.throne = clamp(
    0.5 * p.legit + (p.gold > 0 ? 0.15 : 0) + 0.2 * p.ruler.amb + (t.mode === 'state' ? 0.25 : 0),
  );
  t.altar = clamp(
    (r.folk ? 0.15 : t.share * (0.2 + 0.45 * r.hier) + 0.9 * t.land + (s ? 0.12 * s.head.amb : 0)) *
      (t.mode === 'apart' ? 0.5 : 1) +
      (t.cursed ? 0.15 : 0),
  );
  t.grip += (clamp(t.throne - t.altar, -1, 1) - t.grip) * 0.3;
}
/** A crowning, and what was in the air while it lasted. */
function blessing({ w, p, t, r, s }: Hall): string[][] {
  const [who, realm, head] = [p.ruler.name, P(p), headName(s)];
  const seat = townAt(w, s.at);
  const air = [''];
  if (t.grip < -0.15) air.push('. Everybody sees which of the two is kneeling', '. The oath has a sentence more than the last one had');
  if (t.grip > 0.15) air.push('. The words of the prayer had been sent to the temple beforehand', '. The temple is told when to begin, and when to stop');
  if (t.land > 0.12) air.push(`. The temples own ${Math.round(t.land * 100)}% of what the realm earns, and are thanked with more`);
  else air.push('. The temple is thanked with a valley');
  if (p.ruler.piety > 0.7) air.push(`. ${who} means every word of it`);
  if (p.ruler.piety < 0.3) air.push(`. ${who} looks at the windows`);
  if (p.legit < 0.35) air.push('. It was needed: not everybody had been sure', '. After that, the doubts are whispered');
  if ((t.share ?? 1) < 0.4) air.push(`. Most people in the realm do not keep ${F(r)}, and it is a quiet day in the streets`);
  if (seat && s.at !== p.cap) air.push(`. The road from ${V(seat)} was long, and so is the hymn`);
  if (t.hurt && w.year - t.hurt.y < 60) air.push(`. Nobody mentions ${t.hurt.s}`);
  if (s.anti) air.push(`. ${s.title} ${s.anti.name}, the other one, says that it does not count`);
  return [
    [
      `${head} blesses ${who} as ruler of ${realm}`,
      `${who} of ${realm} kneels before ${head} and gets up as a ruler by the will of ${r.god}`,
      `${who} rules ${realm} with the blessing of ${head}`,
      `${head} puts oil on the forehead of ${who} of ${realm}`,
    ],
    air,
  ];
}
const DEEDS: { odds: (h: Hall) => number; act: (h: Hall) => void }[] = [
  {
    // A new ruler wants to be seen being blessed.
    odds: ({ p, t }) =>
      t.crowned !== p.ruler.from && !t.cursed && t.mode !== 'apart' && t.grip < 0.4
        ? monarchic(p.gov)
          ? 0.9
          : 0.1
        : 0,
    act: h => {
      const { p, t } = h;
      t.crowned = p.ruler.from;
      p.legit = clamp(p.legit + 0.05);
      t.land = clamp(t.land + 0.01, 0, 0.35);
      court(
        h,
        h.s.past.length || p.cells > 330 ? 0 : 1,
        woven(h.w, ...blessing(h)),
      );
    },
  },
  {
    // An empty treasury looks at a full temple.
    odds: ({ p, t }) =>
      t.land > 0.09 && p.gold < p.income * 2 ? 1.1 * p.ruler.amb * (1.3 - p.ruler.piety) : 0,
    act: h => {
      const { w, p, t } = h;
      p.gold += p.income * t.land * 25;
      const was = t.land;
      t.land *= 0.3;
      t.hurt = { y: w.year, s: 'the seizing of the temple lands' };
      p.unrest = clamp(p.unrest + 0.02);
      court(
        h,
        2,
        fresh(w, [
          `The treasury of ${P(p)} is empty and the temples are not. ${p.ruler.name} takes their land, ${Math.round(was * 100)}% of all the realm earns, and melts the lamps`,
          `${p.ruler.name} of ${P(p)} sends clerks to count the temple silver. The clerks do not leave, but the silver does`,
          `${p.ruler.name} of ${P(p)} borrows the temple lands and does not say for how long`,
        ]),
      );
    },
  },
  {
    // A strong throne would like a temple that works for it.
    odds: ({ w, p, t }) =>
      t.mode !== 'state' &&
      t.grip > 0.12 &&
      (t.share ?? 0) > 0.35 &&
      !(has(p.k0, p.k1, TK.enlighten) && chance(w, 0.7))
        ? 0.35 * p.ruler.amb * p.legit
        : 0,
    act: h => {
      const { w, p, t, r, s } = h;
      t.mode = 'state';
      t.since = w.year;
      t.hurt = { y: w.year, s: 'the new law that puts priests under the crown' };
      court(
        h,
        2,
        fresh(w, [
          `${p.ruler.name} of ${P(p)} will choose its priests from now on. ${headName(s)} learns of it from a traveller`,
          `By a law of ${P(p)}, ${F(r)} there answers to ${p.ruler.name} and no longer to ${headName(s)}. The hymns stay the same`,
        ]),
      );
    },
  },
  {
    odds: ({ p, t }) =>
      t.mode !== 'apart' && has(p.k0, p.k1, TK.enlighten) && p.gov !== 'theocracy'
        ? 0.35 * (1.2 - p.ruler.piety)
        : 0,
    act: h => {
      const { w, p, t } = h;
      t.mode = 'apart';
      t.since = w.year;
      t.land *= 0.6;
      t.cursed = undefined;
      for (const i of cellsOf(p.id)) if (w.rel[i] !== p.rel) w.unrest[i] *= 0.8;
      court(
        h,
        2,
        fresh(w, [
          `${P(p)} writes a line between temple and state. From today a priest is a citizen in odd clothes`,
          `${P(p)} stops paying its priests and stops listening to them. Those who pray elsewhere sleep better`,
        ]),
      );
    },
  },
  {
    // The head of the faith strikes back with the only weapon there is.
    odds: ({ w, t, s }) =>
      t.hurt && w.year - t.hurt.y < 30 && !t.cursed && t.mode !== 'apart' && !s.captive
        ? 1.4 * (0.4 + s.head.amb)
        : 0,
    act: h => {
      const { w, p, t, s } = h;
      t.cursed = { y: w.year, s: t.hurt!.s };
      p.legit = clamp(p.legit - 0.12, 0.02);
      for (const i of cellsOf(p.id)) if (w.rel[i] === p.rel) w.unrest[i] = clamp(w.unrest[i] + 0.05);
      court(
        h,
        2,
        fresh(w, [
          `${headName(s)} curses ${p.ruler.name} of ${P(p)} for ${t.hurt!.s}. Nobody who prays may share a table with a cursed ruler`,
          `For ${t.hurt!.s}, ${headName(s)} strikes the name of ${p.ruler.name} of ${P(p)} from the prayers. Some priests cough when they reach the gap`,
          `The doors of the temples close to ${p.ruler.name} of ${P(p)}, by order of ${headName(s)}. The reason given is ${t.hurt!.s}`,
        ]),
      );
    },
  },
  {
    // A cursed ruler with a shaky throne cannot wait it out.
    odds: ({ p, t }) => (t.cursed && t.grip < 0.15 ? 2.2 * (1.1 - p.legit) : 0),
    act: h => {
      const { w, p, t, s } = h;
      const c = t.cursed!;
      t.cursed = undefined;
      t.hurt = undefined;
      t.crowned = p.ruler.from;
      t.land = clamp(t.land + 0.05, 0, 0.35);
      if (t.mode === 'state') t.mode = 'old';
      p.legit = clamp(p.legit + 0.12);
      court(
        h,
        2,
        fresh(w, [
          `${p.ruler.name} of ${P(p)} walks to ${headName(s)} with a lamp and no guards, and is forgiven for ${c.s}. The land is given back, with interest`,
          `After ${Math.max(1, w.year - c.y)} years under a curse, ${p.ruler.name} of ${P(p)} asks for pardon in front of everyone. ${headName(s)} takes a long time to answer`,
        ]),
      );
    },
  },
  {
    // Or names someone more agreeable.
    odds: ({ t, s }) => (t.cursed && t.grip > 0.05 && !s.anti ? 0.9 : 0),
    act: h => {
      const { w, p, s, t } = h;
      const rival = person(w, p.cul, 50);
      s.anti = { name: rival.name, by: p.id, from: w.year, at: p.cap };
      t.cursed = undefined;
      court(
        h,
        2,
        fresh(w, [
          `Cursed by one ${s.title}, ${p.ruler.name} of ${P(p)} makes another. ${s.title} ${rival.name} sits in ${V(townAt(w, p.cap)!)} and forgives everything`,
          `There are now two heads of one faith. ${headName(s)} says there is one. ${s.title} ${rival.name}, who lives at the expense of ${P(p)}, agrees`,
        ]),
      );
    },
  },
];
function halls(w: World) {
  for (const id of w.alive) {
    const c = w.courts?.[id];
    if (!c || (w.year + id) % INTRIGUE.beat !== 1) continue;
    const p = w.pol[id];
    const r = w.religions[p.rel];
    const s = seeOf(w, p.rel);
    measure(w, p, c.temple, r, s);
    if (!s || !townAt(w, p.cap)) continue;
    const h: Hall = { w, p, t: c.temple, r, s };
    if (c.temple.cursed) p.legit = clamp(p.legit - 0.01, 0.02);
    if (!chance(w, 0.3)) continue;
    // The odds add up to at most one deed, and often to none.
    const all = DEEDS.map(d => ({ d, o: d.odds(h) }));
    const sum = all.reduce((a, b) => a + b.o, 0);
    if (chance(w, Math.min(0.85, sum * 0.5))) wpick(w, all, q => q.o)?.d.act(h);
  }
}

// What the head does ------------------------------------------------------------------------------------------------

const faithful = (w: World, r: Religion) =>
  w.alive.map(i => w.pol[i]).filter(p => p.rel === r.id && p.cells >= INTRIGUE.least);
function flee(w: World, r: Religion, s: See, why: string) {
  const from = townAt(w, s.at);
  const to = w.cities
    .filter(
      t =>
        t && !t.dead && t.cell !== s.at && w.rel[t.cell] === r.id && w.pol[holder(w, t.cell)]?.rel === r.id,
    )
    .sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  if (!to) return false;
  s.at = to.cell;
  s.captive = undefined;
  say(
    w,
    s,
    wide(w, r, 2),
    fresh(w, [
      `${headName(s)} leaves ${from ? V(from) : 'a dead city'} at night, because ${why}. ${F(r)} is ruled from ${V(to)} now`,
      `${F(r)} moves its seat to ${V(to)}, because ${why}. The archives follow by cart`,
    ]),
  );
  return true;
}
function heal(w: World, r: Religion, s: See) {
  const a = s.anti!;
  const p = w.pol[a.by];
  const yrs = w.year - a.from;
  s.anti = undefined;
  if (!p.died && p.rel === r.id && w.rel[p.cap] === r.id && yrs > 20 && chance(w, 0.45)) {
    const x = foundFaith(w, p.cap, [r], 'schism');
    for (const i of cellsOf(p.id)) {
      if (w.rel[i] === r.id && chance(w, 0.85)) {
        w.rel[i] = x.id;
        w.rel2[i] = r.id;
        w.rmix[i] = 0.25;
      }
    }
    p.rel = x.id;
    x.how = `Broke from ${the(r.name)} after ${yrs} years of two heads`;
    say(
      w,
      s,
      2,
      `After ${yrs} years with two heads, ${F(r)} breaks in two. ${P(p)} and its ${s.title} go their own way as ${F(x)}`,
      p.cap,
    );
  } else {
    say(
      w,
      s,
      wide(w, r, 1),
      `A council in ${V(townAt(w, s.at)!)} settles which ${s.title} is the real one. It is ${s.head.name}. ${a.name} is given a garden to look after`,
    );
  }
}
const ACTS: {
  odds: (w: World, r: Religion, s: See) => number;
  act: (w: World, r: Religion, s: See) => void;
}[] = [
  {
    // A council, which makes a faith either stricter or kinder.
    odds: (w, r, s) => (s.anti && w.year - s.anti.from > 12 ? 1.5 : 0.2 + 0.25 * r.hier),
    act: (w, r, s) => {
      const t = townAt(w, s.at)!;
      if (s.anti && w.year - s.anti.from > 12) {
        r.zeal = clamp(r.zeal + 0.07, 0.12, 1);
        return heal(w, r, s);
      }
      say(w, s, wide(w, r, 1), council(w, r, s, t, headName(s)));
    },
  },
  {
    // A book is burned, and that town really forgets.
    odds: (w, r, s) =>
      r.toler < 0.5 && has(w.k0[s.at], w.k1[s.at], TK.writing) ? 0.6 * r.zeal * (1.2 - r.toler) : 0,
    act: (w, r, s) => {
      const t = wpick(
        w,
        w.cities.filter(c => c && !c.dead && w.rel[c.cell] === r.id && c.pop > 3),
        c => c.pop,
      );
      if (!t) return;
      const list = ['philosophy', 'science', 'medicine', 'math', 'enlighten', 'genes', 'printing'].filter(k =>
        has(w.k0[t.cell], w.k1[t.cell], TK[k]),
      );
      if (!list.length) return;
      const k = pick(w, list);
      forget(w, t.cell, TK[k]);
      const name = TECHS[TK[k]].name.toLowerCase();
      say(
        w,
        s,
        wide(w, r, 1),
        fresh(w, [
          `${headName(s)} bans every book on ${name}, and ${V(t)} burns its copies in the market. Nobody there will admit to remembering any of it`,
          `The books on ${name} in ${V(t)} are piled up and lit, by order of ${headName(s)}. The readers are told to go home and think of something else`,
        ]),
        t.cell,
      );
    },
  },
  {
    // A holy war needs a warlike faith, a head who wants it and a realm ready to go.
    odds: (_w, r, s) => (r.milit > 0.4 && !s.captive ? 0.7 * r.milit * r.zeal * (0.4 + s.head.amb) : 0),
    act: callToArms,
  },
];
function callToArms(w: World, r: Religion, s: See) {
  const holy = w.pol[holder(w, r.holy)];
  for (const p of faithful(w, r).sort((a, b) => b.mil - a.mil)) {
    if (p.wars || p.over || p.exhaust > 0.2) continue;
    const foe = [...p.relto]
      .filter(([q, x]) => {
        const o = w.pol[q];
        return (
          x.border > 0.5 && !x.ally && x.truce < w.year && o.rel !== r.id && !o.over && o.mil < p.mil * 1.3
        );
      })
      .map(([q]) => w.pol[q])
      .sort((a, b) => Number(b === holy) - Number(a === holy) || a.mil - b.mil)[0];
    if (!foe) continue;
    say(
      w,
      s,
      wide(w, r, 2),
      fresh(w, [
        `${headName(s)} preaches war from the steps in ${V(townAt(w, s.at)!)}${foe === holy ? `. ${P(foe)} holds the holy city` : ''}. ${p.ruler.name} of ${P(p)} is in the front row`,
        `Whoever marches on ${P(foe)} is forgiven in advance, says ${headName(s)}. ${P(p)} has a great deal to be forgiven`,
      ]),
    );
    war(w, p, foe, 'faith');
    return;
  }
}
function lives(w: World, r: Religion, s: See) {
  let dies = false;
  for (let k = 0; k < 5; k++) dies ||= chance(w, mortal(w, s.head));
  if (!dies) return;
  const p = w.pol[holder(w, s.at)];
  const t = p && w.courts?.[p.id]?.temple;
  const killed = s.captive && chance(w, 0.3);
  close(w, s, killed ? `died in the keeping of ${w.pol[s.captive!.by].name}` : 'died in office');
  const was = headName(s);
  const bent = t && p.rel === r.id && t.grip > 0.25;
  nextHead(
    w,
    s,
    bent ? `chosen in ${p.name}, by people ${p.ruler.name} had chosen first` : PHRASE.oldestTemples,
  );
  if (bent || killed) {
    say(
      w,
      s,
      wide(w, r, 1),
      killed
        ? fresh(w, [
            `${was} dies a prisoner of ${P(w.pol[s.captive!.by])}. ${headName(s)} is chosen in a barn, with the doors shut`,
            `The window of ${was} stays dark. ${P(w.pol[s.captive!.by])} speaks of a cold. The temples choose ${headName(s)}, and do not say where`,
          ])
        : fresh(w, [
            `${was} is dead. ${headName(s)} is chosen while the guards of ${P(p)} wait outside, and suits ${p.ruler.name} very well`,
            `${headName(s)} follows ${was}. ${p.ruler.name} of ${P(p)} had the robe made beforehand, and it fits`,
            `The oldest temples meet after the death of ${was}. A list from ${p.ruler.name} of ${P(p)} lies on every chair. It has one name on it: ${headName(s)}`,
            `${was} is buried on one day, and ${headName(s)} is chosen on the next. ${P(p)} had paid for both`,
            `Nobody had heard of ${headName(s)} until ${was} died and ${p.ruler.name} of ${P(p)} mentioned the name`,
      `${was} has died. ${p.ruler.name} of ${P(p)} weeps, and has ${headName(s)} brought in by the side door before noon`,
      `${headName(s)} is the new head of the faith after ${was}, by the free choice of the temples and the wish of ${p.ruler.name}, in the other order`,
      `After ${was} comes ${headName(s)}, who used to teach ${p.ruler.name} of ${P(p)} to read, and marks gently`,
      `Three were thought of to follow ${was}. Two of them withdraw after dinner with ${p.ruler.name} of ${P(p)}. ${headName(s)} had not been invited, and is chosen`,
          ]),
    );
  }
}
/** Where the seat is, and who holds it, decides how free its head is. */
function place(w: World, r: Religion, s: See) {
  const h = holder(w, s.at);
  const town = townAt(w, s.at);
  if (!town || !h) {
    if (!flee(w, r, s, town ? 'no one was left to guard it' : 'the city around it had died')) {
      delete w.sees![r.id];
    }
    return;
  }
  const p = w.pol[h];
  if (s.captive && (s.captive.by !== h || p.rel === r.id)) {
    const by = w.pol[s.captive.by];
    say(
      w,
      s,
      wide(w, r, 1),
      `${headName(s)} is free again, after ${w.year - s.captive.from} years in the keeping of ${P(by)}`,
    );
    s.captive = undefined;
  }
  if (p.rel === r.id || w.religions[p.rel].folk) return;
  if (!s.captive) {
    // A tolerant realm lets a strange priest live in peace.
    if (!chance(w, 0.35 * (1.05 - w.religions[p.rel].toler))) return;
    if (chance(w, 0.4) && flee(w, r, s, `${P(p)} holds the city and prays to ${w.religions[p.rel].god}`)) {
      return;
    }
    s.captive = { by: h, from: w.year };
    say(
      w,
      s,
      wide(w, r, 2),
      fresh(w, [
        `${headName(s)} is a prisoner in ${V(town)}. ${P(p)} calls it protection`,
        `${P(p)} holds ${V(town)}, and ${headName(s)} with it. Letters to the faithful now arrive already opened`,
      ]),
    );
    for (const q of faithful(w, r)) {
      if (relOf(q, h).border > 0.5) {
        wrong(w, q, p, `It keeps ${headName(s)} a prisoner in ${town.name}`, 0.15);
      }
    }
  } else if (w.year - s.captive.from > 40 && chance(w, 0.15)) {
    flee(w, r, s, `${w.year - s.captive.from} years of guards were enough`);
  }
}
export function clergy(w: World) {
  halls(w);
  for (const r of w.religions) {
    if (!r || r.folk || (w.year + r.id) % 5) continue;
    const s = seeOf(w, r.id);
    if (!s) {
      if (!r.died && r.hier > 0.42 && r.cells > 24 && w.year - r.born > 20 && chance(w, 0.4)) raiseSee(w, r);
      continue;
    }
    if (r.died || r.cells < 4) {
      delete w.sees![r.id];
      continue;
    }
    place(w, r, s);
    if (!seeOf(w, r.id)) continue;
    if (s.anti && (w.pol[s.anti.by].died || w.pol[s.anti.by].rel !== r.id)) s.anti = undefined;
    lives(w, r, s);
    if (chance(w, INTRIGUE.see) && townAt(w, s.at)) {
      // Doing nothing is also an answer, and the usual one.
      if (chance(w, 0.4)) continue;
      const go = wpick(w, ACTS, a => a.odds(w, r, s));
      go?.act(w, r, s);
    }
  }
}
