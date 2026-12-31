// A sky full of watchers. Gods here live on stories. They pay coins to back one person each, their company is a nebula, and
// every open act costs them probability. Down below, scenarios fall on a region without asking. Whoever comes out alive
// has a story, and whoever was watching gets a share of it.
import { P, V, ev, fresh, index, upper } from '../core';
import { apart } from '../around';
import { clamp } from '../dmath';
import type { AuthKey } from '../divine/authority';
import { AUTHORITIES, authority } from '../divine/authority';
import { bond, skyOf } from '../heaven';
import { nearCity } from '../land';
import { firstNames, personName } from '../language';
import { awaken, count, type God, type Pan } from '../pantheon';
import { chance, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import type { City, Polity, World } from '../types';
import { packOf } from '.';
import { mostGods } from './gods';
import type { Pack } from './pack';
import type { Move } from './moves';
import type { Page } from './page';

/** One kind of trial. All of these are the game's own. */
export interface Trial {
  name: string;
  asks: string;
  /** The share of the people there whom it kills, how far it reaches, and how many years it runs. */ kills: number;
  far: number;
  years: number;
  /** Coins for whoever is left, and what the story is called. */ pays: number;
  tale: string;
}
/** What a pack says about its stream. */
export interface Broadcast {
  name: string;
  trials: Trial[];
  /** Where the first one opens, and who is in it, with the god who backs them if one does. */
  first: { town: string; who: { name: string; god?: string }[] };
}
interface Star {
  god: number;
  coins: number;
  /** Probability in hand, up to 100. */ odds: number;
  /** How much story it has. */ story: number;
  nebula: string;
  /** Whom it backs, by number, or 0. */ backs: number;
}
export interface Incarnation {
  id: number;
  name: string;
  city: number;
  born: number;
  /** Who backs this person, by number of the god, or 0. */ god: number;
  coins: number;
  tales: string[];
}
interface Running {
  n: number;
  trial: number;
  cell: number;
  from: number;
  until: number;
  /** Those who are in it. */ who: number[];
}
export interface Stream {
  id: number;
  n: number;
  stars: Star[];
  people: Incarnation[];
  running: Running[];
  /** The last act of a god that was paid for. */ paid: number;
  dead: number;
  told: [number, string][];
}
/** What each grade needs, by step. The names are in the pack. */
const GRADE = [0, 10, 40, 120];
const LAW = {
  /** Chance in a year that a scenario opens, and how many run at once. */ open: 0.3,
  most: 3,
  /** People who are noticed when one opens. */ cast: 3,
  /** Price of backing somebody. */ price: 20,
  /** Coins in a year for somebody everybody watches with. */ watch: 14,
  /** Probability won in a year, and spent on one open act. */ rest: 2.2,
  act: 30,
  /** Years of silence after spending more than there was. */ silence: 25,
  /** Share of all stories that is forgotten in a year, and how low a grade holds on. */ fade: 0.006,
  hold: 0.6,
  /** Stories that make a person into a constellation. */ rise: 4,
  /** Chance that somebody who is backed travels to a scenario far away. */ travel: 0.15,
  /** What one story adds to an army, and the most of it. */ arms: 0.03,
  top: 0.35,
};
const starOf = (s: Stream, god: number) => s.stars.find(x => x.god === god);
const godOf = (w: World, id: number): God | undefined => w.pan?.gods[id - 1];
/** Constellations are spoken of by their titles. */
const called = (g: God) => g.what ?? g.name;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function said(w: World, s: Stream, weight: 0 | 1 | 2 | 3, line: string, cell = -1) {
  if (weight) s.told.push([w.year, upper(line)]);
  if (s.told.length > 40) s.told.shift();
  ev(w, 'god', weight, line, cell);
}
export function openStream(w: World, pack: Pack): Stream {
  const stars = pack.faiths!.map((f, k) => ({
    god: k + 1,
    coins: 10 + 10 * f.rank,
    odds: 60,
    story: GRADE[f.rank] * 1.3 + 2,
    nebula: f.among ?? '',
    backs: 0,
  }));
  return { id: 0, n: 0, stars, people: [], running: [], paid: 0, dead: 0, told: [] };
}
/** Gods of one nebula keep the peace among themselves, unless they are already at each other's throats. */
function nebulas(w: World, pan: Pan, s: Stream) {
  const sky = skyOf(w, pan);
  for (const a of s.stars) {
    for (const b of s.stars) {
      if (a.god >= b.god || !a.nebula || a.nebula !== b.nebula) continue;
      const old = bond(pan, a.god, b.god);
      if (old?.state === 'war') continue;
      if (old) {
        old.state = 'pact';
        old.until = Math.max(old.until, w.year + 20);
        continue;
      }
      sky.bonds.push({
        a: a.god,
        b: b.god,
        state: 'pact',
        from: w.year,
        until: w.year + 20,
        why: { company: 0.3 },
        hits: [0, 0],
        start: [0, 0],
        next: 0,
      });
    }
  }
}
/** Every open act of a god has a price that no coin covers. Whoever cannot pay it is made to be quiet. */
function probability(w: World, pan: Pan, s: Stream) {
  const sky = skyOf(w, pan);
  for (const x of s.stars) x.odds = clamp(x.odds + LAW.rest, 0, 100);
  for (const t of sky.touches) {
    if (t.id < s.paid || !t.g || t.k === 'rise' || t.k === 'fall') continue;
    const x = starOf(s, t.g);
    const g = godOf(w, t.g);
    if (!x || !g || g.fell) continue;
    x.odds -= LAW.act * num(w, 'stream.price');
    if (x.odds >= 0) continue;
    x.odds = 0;
    g.power = 0;
    g.next = w.year + LAW.silence;
    const line = fresh(w, [
      `${cap(called(g))} has done more than anybody could believe. The sky over ${nearCity(w, t.c)} cracks along a line nobody drew, and it will be ${LAW.silence} years before that voice is heard again`,
      `The bill for the last miracle arrives. ${cap(called(g))} cannot pay it, and is made to sit still for ${LAW.silence} years`,
      `Somebody checks the sums of the last few years, and ${called(g)} loses its voice for ${LAW.silence} years. The other constellations find something to look at on the floor`,
      `Lightning goes up from ${nearCity(w, t.c)} instead of down. That was probability being collected, and ${called(g)} will be quiet for ${LAW.silence} years`,
    ]);
    said(w, s, 1, line, t.c);
  }
  s.paid = sky.touchId + 1;
}
/** Stories fade, coins come in from those who watch along, and grades go up and down. */
function grades(w: World, pan: Pan, s: Stream) {
  for (const g of pan.gods) {
    if (!g.fell && !starOf(s, g.id)) {
      s.stars.push({ god: g.id, coins: 5, odds: 40, story: 4, nebula: '', backs: 0 });
    }
  }
  s.stars = s.stars.filter(x => !godOf(w, x.god)!.fell);
  // Whoever was backed by a god that is gone is on their own.
  for (const p of s.people) if (p.god && godOf(w, p.god)!.fell) p.god = 0;
  for (const x of s.stars) {
    const g = godOf(w, x.god)!;
    x.coins = Math.min(400, x.coins + LAW.watch * g.share);
    x.story += g.share * 2 - x.story * LAW.fade;
    const now = g.rank ?? 0;
    if (now < 3 && x.story >= GRADE[now + 1]) {
      g.rank = now + 1;
      const step = packOf(w.cfg)!.ranks![g.rank];
      said(
        w,
        s,
        g.rank > 1 ? 2 : 1,
        `${cap(called(g))} has enough story behind it now to be called ${step}. The seats nearby are moved a little`,
      );
    } else if (now && x.story < GRADE[now] * LAW.hold) {
      g.rank = now - 1;
      const step = packOf(w.cfg)!.ranks![g.rank];
      said(w, s, 1, `Nobody has told a new story about ${called(g)} for a long time. It is only ${step} now`);
    }
  }
}
const personOf = (s: Stream, id: number) => s.people.find(x => x.id === id);
const cellOf = (w: World, x: Incarnation) => w.cities[x.city]?.cell ?? -1;

function leave(s: Stream, x: Incarnation) {
  s.people.splice(s.people.indexOf(x), 1);
  for (const r of s.running) r.who = r.who.filter(id => id !== x.id);
  const star = starOf(s, x.god);
  if (star?.backs === x.id) star.backs = 0;
}
/** Somebody whom the pack knows by name. */
function enlist(w: World, s: Stream, p: { name: string; god?: string }, city: number): number {
  const g = w.pan!.gods.find(x => x.name === p.god);
  const x = { id: ++s.id, name: p.name, city, born: w.year - 26, god: g?.id ?? 0, coins: 0, tales: [] };
  s.people.push(x);
  const star = g && starOf(s, g.id);
  if (star) star.backs = x.id;
  return x.id;
}
/**
 * The name, or the next one in the books that nobody alive is using. It rolls no dice, so the
 * rest of the history is as it was. The people's own list is tried first, then the other lists.
 */
function unused(s: Stream, pack: Pack, pool: string, name: string): string {
  const taken = new Set(s.people.map(x => x.name));
  if (!taken.has(name)) return name;
  const own = firstNames(pool);
  const list = own.find(names => names.includes(name)) ?? own[0];
  const at = list.indexOf(name) + 1;
  const others = Object.keys(pack.speech ?? {}).flatMap(key => firstNames(key).flat());
  const inTurn = [list.slice(at), list.slice(0, at), own.flat(), others].flat();
  return inTurn.find(other => !taken.has(other)) ?? name;
}
/** A scenario falls on a town and everything around it. */
function open(w: World, s: Stream, d: Broadcast, asked = -1) {
  if (asked < 0 && (s.running.length >= LAW.most || (s.n && !chance(w, LAW.open * num(w, 'stream.often'))))) return;
  const towns = w.cities.filter(
    c => c && !c.dead && c.pop > 5 && !s.running.some(r => apart(w.m, r.cell, c.cell) < 100),
  );
  const begins = s.n ? undefined : towns.find(c => c.name === d.first.town);
  const town = begins ?? wpick(w, towns, c => Math.sqrt(c.pop));
  if (!town) return;
  const trial = begins ? 0 : asked < 0 ? rint(w, d.trials.length) : asked;
  const t = d.trials[trial];
  const who: number[] = [];
  for (const x of s.people) {
    const c = cellOf(w, x);
    const near = c >= 0 && apart(w.m, c, town.cell) <= t.far * t.far;
    if (!near && !(x.god && chance(w, LAW.travel))) continue;
    if (!near) x.city = town.id;
    who.push(x.id);
  }
  const lang = w.cultures[w.cul[town.cell]].lang;
  for (let k = 0; k < LAW.cast; k++) {
    const born = personName(w, w.langs, lang, chance(w, 0.5));
    const pool = w.langs[lang].real;
    const x = {
      id: ++s.id,
      name: pool ? unused(s, packOf(w.cfg)!, pool, born) : born,
      city: town.id,
      born: w.year - 17 - rint(w, 25),
      god: 0,
      coins: 0,
      tales: [],
    };
    s.people.push(x);
    who.push(x.id);
  }
  if (begins) for (const p of d.first.who) who.push(enlist(w, s, p, town.id));
  s.n++;
  s.running.push({ n: s.n, trial, cell: town.cell, from: w.year, until: w.year + t.years, who });
  said(
    w,
    s,
    s.n === 1 ? 3 : 1,
    s.n === 1
      ? `At seven in the evening something small with horns appears in the air over ${V(town)} and explains the rules. The first scenario is called ${t.name}. ${t.asks}. Nobody was asked`
      : fresh(w, [
          `Scenario ${s.n} opens over ${V(town)}: ${t.name}. ${t.asks}`,
          `A dokkaebi clears its throat over ${V(town)}. Scenario ${s.n}, ${t.name}. ${t.asks}`,
          `The ${d.name} turns its lights on ${V(town)}. Scenario ${s.n} is ${t.name}. ${t.asks}`,
        ]),
    town.cell,
  );
}
/** What a scenario does to the country it runs in, year by year. */
function toll(w: World, s: Stream, r: Running, t: Trial) {
  const share = (t.kills / t.years) * num(w, 'stream.kills');
  for (const i of w.m.landCells) {
    if (apart(w.m, i, r.cell) > t.far * t.far) continue;
    const gone = w.pop[i] * Math.min(0.6, share);
    w.pop[i] -= gone;
    s.dead += gone;
    w.unrest[i] = clamp(w.unrest[i] + 0.06);
  }
}
/** It is over. Some of them walk out. */
function close(w: World, s: Stream, d: Broadcast, r: Running) {
  const t = d.trials[r.trial];
  const at = nearCity(w, r.cell);
  const names: string[] = [];
  for (const id of r.who) {
    const x = personOf(s, id);
    if (!x) continue;
    const hope =
      0.42 + 0.12 * Math.min(3, x.tales.length) + (x.god ? 0.15 : 0) + Math.min(0.1, x.coins / 400);
    if (!chance(w, hope)) {
      leave(s, x);
      const g = godOf(w, x.god);
      if (g) {
        said(
          w,
          s,
          x.tales.length > 2 ? 2 : 1,
          `${x.name} does not come out of ${t.name} in ${at}. ${cap(called(g))} watched to the end, and has closed the window`,
          r.cell,
        );
      }
      continue;
    }
    const tale = `${t.tale}, ${at.replace(/\[\[\w+\|([^\]]*)\]\]/, '$1')}`;
    if (!x.tales.includes(tale)) x.tales.push(tale);
    x.coins += t.pays;
    names.push(x.name);
    const star = starOf(s, x.god);
    if (star) {
      star.story += 3 + x.tales.length;
      star.coins += t.pays / 2;
    }
  }
  said(
    w,
    s,
    names.length ? 1 : 2,
    names.length
      ? fresh(w, [
          `${t.name} is over in ${at}. ${listed(names)} walked out, with ${t.pays} coins${names.length > 1 ? ' each' : ''} and a story`,
          `The lights over ${at} go out. ${listed(names)} are still standing. The rest is not mentioned`.replace(
            / are still/,
            names.length > 1 ? ' are still' : ' is still',
          ),
        ])
      : `${t.name} is over in ${at}, because there is nobody left in it to go on`,
    r.cell,
  );
}
/** Up to five names in a row. Two who share a name are told apart, so that nobody is listed twice. */
const listed = (all: string[]) => {
  const n = all.slice(0, 5).map((name, i) => (all.indexOf(name) < i ? `another ${name}` : name));
  return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};
/** Gods without anybody to watch choose somebody who has lived through something. */
function sponsor(w: World, s: Stream) {
  for (const x of s.stars) {
    const g = godOf(w, x.god)!;
    if (x.backs || x.coins < LAW.price || w.year < g.next - LAW.silence || !chance(w, 0.25)) continue;
    const free = s.people.filter(p => !p.god && p.tales.length);
    const p = wpick(w, free, q => q.tales.length);
    if (!p) return;
    p.god = x.god;
    p.coins += LAW.price;
    x.coins -= LAW.price;
    x.backs = p.id;
    const gift = authority(g.auth?.[0]?.k ?? ('luck' as AuthKey)).name;
    said(
      w,
      s,
      1,
      fresh(w, [
        `${cap(called(g))} backs ${p.name} of ${nearCity(w, cellOf(w, p))} with ${LAW.price} coins and a stigma to do with ${gift}`,
        `${p.name} of ${nearCity(w, cellOf(w, p))} signs with ${called(g)}. The contract is short. The stigma that comes with it has to do with ${gift}`,
      ]),
      cellOf(w, p),
    );
  }
}
/** Enough stories, and a person becomes one of those who watch. */
function rise(w: World, pan: Pan, s: Stream) {
  if (pan.gods.filter(g => !g.fell).length >= mostGods(w)) return;
  const x = s.people.find(p => p.tales.length >= LAW.rise);
  const cell = x ? cellOf(w, x) : -1;
  if (!x || cell < 0 || !chance(w, 0.3)) return;
  const auth = pick(w, [
    'freedom',
    'memory',
    'luck',
    'war',
    'hearth',
    'night',
  ] satisfies (keyof typeof AUTHORITIES)[]);
  index(w);
  const g = awaken(w, w.cul[cell], {
    ear: 0.35,
    name: x.name,
    temper: authority(auth).temper,
    power: 6,
    mind: false,
    at: cell,
    faith: `Followers of ${x.name}`,
    line: `${x.name} of ${nearCity(w, cell)} has ${x.tales.length} stories, and they are told by people who never met ${x.name}. A new constellation is in the sky, and it knows what the ground looks like`,
  });
  g.born = w.year;
  g.root = cell;
  g.rank = 1;
  g.what = `the Survivor of ${x.tales[0].split(', ').pop()}`;
  g.auth = [{ k: auth, y: w.year, how: 'From what people say about it' }];
  g.tale = [
    { y: x.born, s: `${x.name} was born` },
    ...x.tales.map(t => ({ y: w.year, s: `It has this story: ${t}` })),
  ];
  leave(s, x);
  s.stars.push({ god: g.id, coins: x.coins, odds: 50, story: 18, nebula: '', backs: 0 });
  count(w);
}
/** The one year of it. */
export function stream(w: World) {
  const s = w.fiction?.stream;
  const d = packOf(w.cfg)?.stream;
  const pan = w.pan;
  if (!s || !d || !pan) return;
  if (w.year % 5 === 1) nebulas(w, pan, s);
  probability(w, pan, s);
  grades(w, pan, s);
  for (const r of [...s.running]) {
    toll(w, s, r, d.trials[r.trial]);
    if (w.year < r.until) continue;
    s.running.splice(s.running.indexOf(r), 1);
    close(w, s, d, r);
  }
  open(w, s, d);
  sponsor(w, s);
  rise(w, pan, s);
  for (const x of [...s.people]) {
    const idle = !x.god && !x.tales.length && !s.running.some(r => r.who.includes(x.id));
    if (idle || w.year - x.born > 74 + (x.id % 17)) leave(s, x);
  }
}
/** What a player can do from behind the screen. */
export function streamMoves(w: World): Move[] {
  const s = w.fiction?.stream;
  const d = packOf(w.cfg)?.stream;
  if (!s || !d || !w.pan) return [];
  const star = (x: Star): [number, string] => [x.god, cap(called(godOf(w, x.god)!))];
  const stars = s.stars.filter(x => !godOf(w, x.god)!.fell).sort((a, b) => b.story - a.story || a.god - b.god);
  const people = s.people
    .filter(x => x.tales.length || x.god || s.running.some(r => r.who.includes(x.id)))
    .sort((a, b) => b.tales.length - a.tales.length || a.id - b.id);
  const out: Move[] = [];
  if (s.n) {
    out.push({
      key: 'scenario',
      name: 'Open a scenario',
      says: 'You choose which one. The stream chooses the town, and prefers a large one',
      ask: 'Which one',
      picks: d.trials.map((t, k): [number, string] => [k, `${cap(t.name)}. ${t.asks}`]),
      does: (_, k) => {
        const n = s.n;
        open(w, s, d, k);
        return s.n > n ? '' : 'There is no town left that is far enough from the others.';
      },
    });
  }
  if (people.length) {
    out.push({
      key: 'coins',
      name: 'Send somebody coins',
      says: 'A hundred coins, from nobody in particular. They help to live through what comes',
      ask: 'Whom',
      picks: people.slice(0, 40).map(x => [x.id, `${x.name}, ${x.tales.length} ${x.tales.length === 1 ? 'story' : 'stories'}, ${Math.round(x.coins)} coins`]),
      does: (_, id) => {
        const x = personOf(s, id)!;
        x.coins += 100;
        said(w, s, 1, `${x.name} of ${nearCity(w, cellOf(w, x))} is sent a hundred coins by somebody who does not sign. The constellations look at each other`, cellOf(w, x));
        return '';
      },
    });
  }
  if (stars.length) {
    out.push(
      {
        key: 'odds',
        name: 'Pay the probability of a constellation',
        says: 'It can act in the open again, about three times, before anybody asks how that was possible',
        ask: 'Whose',
        picks: stars.map(star),
        does: (_, id) => {
          starOf(s, id)!.odds = 100;
          said(w, s, 1, `Somebody has paid the bill of ${called(godOf(w, id)!)}. It rolls up its sleeves`);
          return '';
        },
      },
      {
        key: 'hush',
        name: 'Silence a constellation',
        says: `No sign and no miracle from it for ${LAW.silence} years. Those it backs are on their own for as long`,
        ask: 'Which one',
        picks: stars.map(star),
        does: (_, id) => {
          const g = godOf(w, id)!;
          starOf(s, id)!.odds = 0;
          g.power = 0;
          g.next = w.year + LAW.silence;
          said(w, s, 2, `The channel of ${called(g)} goes dark in the middle of a sentence. It will be ${LAW.silence} years`);
          return '';
        },
      },
    );
  }
  return out;
}
/** What backed people add to the army of the realm they live in. */
export function storiedArms(w: World, p: Polity): number {
  const s = w.fiction?.stream;
  if (!s) return 0;
  let sum = 0;
  for (const x of s.people) {
    const c = cellOf(w, x);
    if (x.god && c >= 0 && w.own[c] === p.id) sum += LAW.arms * x.tales.length;
  }
  return Math.min(LAW.top, sum) * num(w, 'stream.arms');
}
/** How far a god is from the next grade, for its page. */
export function stepOf(s: Stream, god: number): string {
  const x = starOf(s, god);
  if (!x) return 'Nobody tells its story any more';
  const next = GRADE.find(need => need > x.story);
  return next
    ? `It has ${Math.round(x.story)} parts of story, and the next grade begins at ${next}`
    : 'There is no grade above it';
}
/** What the page of the world says about it. */
export function streamPage(w: World): Page[] {
  const s = w.fiction?.stream;
  const pack = packOf(w.cfg);
  if (!s || !pack?.stream) return [];
  const trials = pack.stream.trials;
  const town = (x: { city: number }) => {
    const c: City | undefined = w.cities[x.city];
    const realm = c && !c.dead && w.own[c.cell] ? w.pol[w.own[c.cell]] : undefined;
    // A realm named after its only town is not said twice.
    const p = realm && realm.name !== c!.name ? `, ${P(realm)}` : '';
    return c ? `${V(c)}${p}` : 'nowhere anybody knows';
  };
  return [
    {
      name: `The ${pack.stream.name}`,
      says: s.running.length ? undefined : 'No scenario is running at the moment',
      rows: [
        ...s.running.map(r => {
          const t = trials[r.trial];
          const says = `Over ${nearCity(w, r.cell)} until year ${r.until}. ${t.asks}. ${r.who.length} people in it are being watched`;
          return [`${r.n}. ${t.name[0].toUpperCase()}${t.name.slice(1)}`, says] as [string, string];
        }),
        [
          'Scenarios so far',
          `${s.n}. About ${(Math.round(s.dead) * 1000).toLocaleString('en')} people did not live through them`,
        ],
      ],
      log: s.told.slice(-12),
    },
    {
      name: 'Constellations',
      rows: [...s.stars]
        .sort((a, b) => b.story - a.story)
        .map(x => {
          const g = godOf(w, x.god)!;
          const backs = personOf(s, x.backs);
          return [
            g.what ? `${cap(g.what)}${cap(g.name) === cap(g.what) ? '' : ` (${g.name})`}` : g.name,
            `${cap(pack.ranks![g.rank ?? 0])}. ${x.nebula ? `Nebula ${x.nebula}` : 'No nebula'}. ${Math.round(x.coins)} coins, ${Math.round(x.odds)}% of its probability. ${backs ? `Backs ${backs.name}` : 'Backs nobody'}`,
          ] as [string, string];
        }),
    },
    {
      name: 'Incarnations',
      says: s.people.some(x => x.tales.length) ? undefined : 'Nobody has a story yet',
      rows: [...s.people]
        .filter(x => x.tales.length)
        .sort((a, b) => b.tales.length - a.tales.length || a.id - b.id)
        .slice(0, 14)
        .map(x => {
          const g = godOf(w, x.god);
          return [
            x.name,
            `${g ? `Backed by ${called(g)}` : 'Backed by nobody'}. ${Math.round(x.coins)} coins. ${x.tales.join('. ')}. Lives in ${town(x)}`,
          ] as [string, string];
        }),
    },
  ];
}
