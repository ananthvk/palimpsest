// People who live outside the law. A gang begins where there is something to take, somebody who needs it and nobody
// watching. It grows by taking up what else pays where it stands and by moving along the routes, buys the people who should
// stop it, fights others for the same streets, and ends on a rope, in an office, or on a throne.
import { P, V, ev as record, fresh, the } from '../core';
import { clamp } from '../dmath';
import { herbName } from '../herbs';
import { nearCity } from '../land';
import { cap, type Concept } from '../language';
import { marksOf, thingsAt } from '../placewords';
import { byname } from './names';
import { kinName, manner, mortal, note, person, plain, type Person } from '../nobles';
import { houseFalls, life, monarchic, newDyn, newRuler, relOf, secede } from '../realm';
import { chance, hash, pick, rint, rnd, wpick } from '../rng';
import { num } from '../rules';
import type { City, EvKind, Polity, Route, World } from '../types';
import { LINES, LINE_KEYS, lookAt, type LineKey, type Look } from './lines';

export interface Gang {
  id: number;
  name: string;
  boss: Person;
  /** What the boss used to be called by those who run from them. */ alias: string;
  cul: number;
  born: number;
  died?: number;
  how?: string;
  /** Where they sleep. */ cell: number;
  lines: LineKey[];
  /** Members, in hundreds. */ men: number;
  gold: number;
  /** How badly the law wants them, 0 to 1. */ heat: number;
  /** Towns where they have a hand in things, and how much of the dark side of each is theirs. */
  towns: Record<number, number>;
  /** Rulers whose people they pay, and since when. */ bought: Record<number, number>;
  /** What they will not do, which every gang is proud of. */ code: number;
  feud?: { with: number; since: number; dead: number };
  /** Bosses before this one. */ past: { name: string; to: number; how: string }[];
  log: [number, string][];
  most: number;
}
export const O = (g: Gang) => `[[o${g.id}|${g.name}]]`;
/** A sentence that begins with the name of a gang begins with a capital. */
const ev = (w: World, kind: EvKind, loud: Parameters<typeof record>[2], says: string, cell: number) =>
  record(
    w,
    kind,
    loud,
    says.replace(/(^|\. )(\[\[\w+\|)?([a-z])/g, (_, a, b, c) => a + (b ?? '') + c.toUpperCase()),
    cell,
  );
export const CODES = [
  'They do not rob widows, and check',
  'They never touch a doctor on the way to somebody',
  'They pay for what they break in inns',
  'They bury everybody, also the others',
  'They do not lie to each other, and have a word for those who did',
  'They let children through, and carry the smaller ones',
  'They take half. Whoever takes all has to rob somebody new every day',
  'They give a tenth to a temple, which has never asked',
  'Nobody works on the day of the boss’s mother',
  'They do not speak about it. Everybody in town speaks about that',
];
const SIZE = { band: 1.5, company: 6, ring: 18 };
/** What people call it, by how large it has grown. */
export const sizeOf = (g: Gang) => {
  const towns = Object.keys(g.towns).length;
  if (g.men > SIZE.ring && towns > 3 && g.lines.length > 2) return 'syndicate';
  if (g.men > SIZE.company) return 'company';
  return g.men > SIZE.band ? 'gang' : 'band';
};
const RATE = {
  /** Chance a year that somebody begins, for each place that is looked at. */ begins: 0.09,
  looks: 10,
  most: 34,
};
export const gangs = (w: World) => (w.gangs ?? []).filter(g => !g.died);
export const gangsIn = (w: World, city: number) => gangs(w).filter(g => g.towns[city]);

/** The routes that touch each province, once for everybody who asks this year. */
function traffic(w: World): Map<number, Route[]> {
  const at = new Map<number, Route[]>();
  for (const r of w.routes) {
    for (const i of r.path) {
      const l = at.get(i);
      if (l) l.push(r);
      else at.set(i, [r]);
    }
  }
  return at;
}
const near = (w: World, at: Map<number, Route[]>, cell: number): Route[] => {
  const all = new Set(at.get(cell) ?? []);
  for (let d = 0; d < 8; d++) for (const r of at.get(w.m.nb[cell * 8 + d]) ?? []) all.add(r);
  return [...all];
};
const PLACE_WORDS: Record<number, string[]> = {
  2: ['White', 'Frost'],
  3: ['Grey', 'Wind'],
  4: ['Pine', 'Snow'],
  5: ['Oak', 'Green'],
  6: ['Reed', 'Hay'],
  7: ['Grass', 'Dust'],
  8: ['Sand', 'Salt'],
  9: ['Thorn', 'Yellow'],
  10: ['Vine', 'Black'],
  11: ['Stone', 'High'],
  12: ['Mud', 'Reed'],
  13: ['Olive', 'Red'],
};
/** Marks of a place that a band can wear, too. */
const LOOKS = new Set<Concept>(['new', 'old', 'great', 'white', 'winter', 'red', 'black', 'gold']);
function nameFor(w: World, line: LineKey, boss: Person, cell: number): string {
  const many = pick(w, LINES[line].many);
  const place = plain(nearCity(w, cell));
  const roll = rint(w, 4);
  const taken = (s: string) => (w.gangs ?? []).some(g => g.name === s);
  const colours = marksOf(w, cell).filter(x => LOOKS.has(x));
  const all = [
    `${boss.name}’s ${many}`,
    `the ${pick(w, PLACE_WORDS[w.m.biome[cell]] ?? ['Grey'])} ${many}`,
    w.city[cell] ? `the ${many} of ${place}` : `the ${cap(pick(w, thingsAt(w, cell)))} ${many}`,
    `the ${cap(pick(w, colours.length ? colours : ['old', 'new', 'nine']))} ${many}`,
  ];
  return [all[roll], ...all].find(s => !taken(s)) ?? `${boss.name}’s ${many}`;
}
function begin(w: World, x: Look, line: LineKey) {
  const cul = w.cul[x.cell];
  const boss = person(w, cul, 22 + rint(w, 16));
  boss.amb = clamp(boss.amb + 0.2);
  const all = (w.gangs ??= []);
  const g: Gang = {
    id: all.length + 1,
    name: nameFor(w, line, boss, x.cell),
    boss,
    alias: byname(w, x.cell),
    cul,
    born: w.year,
    cell: x.cell,
    lines: [line],
    men: 0.2 + rnd(w) * 0.5,
    gold: 1,
    heat: 0.05,
    towns: x.town ? { [x.town.id]: 0.15 } : {},
    bought: {},
    code: hash(w.cfg.seed, all.length, 53) % CODES.length,
    past: [],
    log: [],
    most: 0.5,
  };
  all.push(g);
  const say = pick(w, LINES[line].first)
    .replaceAll('WHO', boss.name)
    .replaceAll('PLACE', nearCity(w, x.cell))
    .replaceAll('BAN', x.ban ? herbName(w, x.ban) : 'it');
  note(g.log, [w.year, say], 30);
  ev(w, 'city', 0, `${say}. People call them ${O(g)}`, x.cell);
}
/** Places are looked at with the eyes of somebody who needs money. */
function temptation(w: World, at: Map<number, Route[]>) {
  const often = num(w, 'outlaws.often');
  const now = gangs(w);
  if (now.length >= RATE.most) return;
  const towns = w.cities.filter(c => c && !c.dead && c.pop > 1.5);
  if (!towns.length) return;
  for (let k = 0; k < RATE.looks; k++) {
    const cell = k % 2 ? pick(w, towns).cell : w.m.landCells[rint(w, w.m.landCells.length)];
    if (w.pop[cell] < 1.5 || now.some(g => g.cell === cell)) continue;
    const x = lookAt(w, cell, near(w, at, cell));
    const line = wpick(w, LINE_KEYS, q => LINES[q].pull(x));
    if (!line) continue;
    const pull = LINES[line].pull(x);
    // Where somebody already runs everything, a beginner is soon an employee.
    const taken = x.town ? gangsIn(w, x.town.id).reduce((s, g) => s + g.towns[x.town!.id], 0) : 0;
    if (chance(w, RATE.begins * often * Math.min(1, pull) * (1 - 0.8 * clamp(taken)))) begin(w, x, line);
  }
}
/** A year of business. */
function work(w: World, g: Gang, at: Map<number, Route[]>) {
  let income = 0;
  const strong = clamp(g.men / 10);
  const seat = near(w, at, g.cell);
  for (const key of g.lines) {
    const line = LINES[key];
    if (key === 'road' || key === 'sea') {
      for (const r of seat) {
        if (r.sea !== (key === 'sea')) continue;
        const take = r.v * (0.05 + 0.15 * strong);
        r.v -= take * 0.5;
        income += take * line.pays;
      }
      if (key === 'sea' && w.woes && chance(w, 0.02 * strong)) w.woes.ships++;
      continue;
    }
    for (const id of Object.keys(g.towns)) {
      const c = w.cities[+id];
      const x = lookAt(w, c.cell, at.get(c.cell) ?? []);
      const take = g.towns[+id] * (0.1 + clamp(line.pull(x))) * line.pays * clamp(c.pop / 25);
      income += take;
      c.trade *= 1 - 0.03 * clamp(take);
      const o = x.realm;
      if (o) o.gold -= take * 0.15;
    }
  }
  g.gold += income - g.men * 0.05;
  g.heat = clamp(
    g.heat * 0.93 +
      g.lines.reduce((s, k) => s + LINES[k].heat, 0) * (0.12 + 0.3 * strong) * (1 - 0.5 * g.boss.wile),
  );
  // People join whoever pays, and whoever is feared.
  const crowd = Object.entries(g.towns).reduce((s, [id, v]) => s + v * w.cities[+id].pop, 0);
  const room = 0.3 + Math.min(g.gold * 0.5, 2 + crowd * 0.12);
  g.men = clamp(g.men + (room - g.men) * 0.08 * (0.6 + g.boss.amb), 0.05, 120);
  g.most = Math.max(g.most, g.men);
  for (const id of Object.keys(g.towns)) {
    const c = w.cities[+id];
    if (c.dead) {
      delete g.towns[+id];
      continue;
    }
    if (c.civic) c.civic.crime = clamp(c.civic.crime + 0.05 * g.towns[+id]);
    g.towns[+id] = clamp(g.towns[+id] + 0.03 * (g.boss.wile + strong - 0.4 - c.pop / 400));
    if (g.towns[+id] <= 0.01) delete g.towns[+id];
  }
}
/** What to do with the money: another line, another town, or somebody's silence. */
function invest(w: World, g: Gang, at: Map<number, Route[]>) {
  if (g.gold < 2 + g.men * 0.3 || !chance(w, 0.12 + 0.2 * g.boss.amb)) return;
  const cells = [g.cell, ...Object.keys(g.towns).map(id => w.cities[+id].cell)];
  const cell = pick(w, cells);
  const x = lookAt(w, cell, near(w, at, cell));
  const next = wpick(
    w,
    LINE_KEYS.filter(k => !g.lines.includes(k)),
    k => LINES[k].pull(x),
  );
  const move = wpick(w, ['line', 'town', 'buy'] as const, k =>
    k === 'line'
      ? next && g.lines.length < 5
        ? LINES[next].pull(x)
        : 0
      : k === 'town'
        ? 0.7
        : x.realm && !g.bought[x.realm.id]
          ? g.heat * 1.5
          : 0,
  );
  if (move === 'line' && next) {
    g.gold -= 1.5;
    g.lines.push(next);
    note(g.log, [w.year, `They take up ${LINES[next].name}`], 30);
  } else if (move === 'town') spread(w, g, at, cell);
  else if (move === 'buy' && x.realm) buy(w, g, x.realm);
}
function spread(w: World, g: Gang, at: Map<number, Route[]>, from: number) {
  const ends = near(w, at, from)
    .flatMap(r => [w.cities[r.a], w.cities[r.b]])
    .filter(c => c && !c.dead && !g.towns[c.id]);
  const to = wpick(w, ends, c => Math.sqrt(c.pop));
  if (!to) return;
  g.gold -= 1;
  g.towns[to.id] = 0.12;
  note(g.log, [w.year, `They have people in ${V(to)}`], 30);
  const n = Object.keys(g.towns).length;
  if (n === 5 || n === 12) {
    ev(
      w,
      'city',
      n > 5 ? 2 : 1,
      `${O(g)} collect in ${n} towns now, ${V(to)} the newest of them. ${g.boss.name}, called ${g.alias}, has a map of the trade routes with better notes than the crown’s`,
      to.cell,
    );
  }
}
function buy(w: World, g: Gang, p: Polity) {
  // A careful ruler has people who are paid enough to say no.
  if (chance(w, 0.35 * p.ruler.stew + 0.25 * w.ctl[p.cap])) {
    g.heat = clamp(g.heat + 0.15);
    note(g.log, [w.year, `They offer money to a judge of ${P(p)}, who writes down the exact amount`], 30);
    return;
  }
  g.gold -= 1.5;
  g.bought[p.id] = w.year;
  g.heat *= 0.4;
  note(g.log, [w.year, `Officials of ${P(p)} are paid by them, monthly and on time`], 30);
}
/** The law, when it can be bothered and has not been paid. */
function hunt(w: World, g: Gang) {
  const o = w.own[g.cell];
  if (!o) return;
  const p = w.pol[o];
  const paid = g.bought[o];
  if (paid) {
    p.rot = clamp(p.rot + 0.002 * clamp(g.men / 20));
    p.gold -= 0.02 * g.men;
    if (chance(w, 0.02 + 0.05 * p.ruler.stew)) exposed(w, g, p);
    return;
  }
  const will =
    g.heat * (0.25 + 0.6 * p.ruler.stew + 0.3 * p.ruler.mart) * (p.wars ? 0.35 : 1) * num(w, 'outlaws.law');
  if (!chance(w, will * 0.3)) return;
  const force = (p.mil * (0.3 + w.ctl[g.cell])) / (p.cells + 5);
  const hide = g.boss.wile + g.men * 0.05 + 0.4 * (1 - w.ctl[g.cell]);
  if (rnd(w) * (force + 0.6) > rnd(w) * hide) return caught(w, g, p);
  g.men *= 0.75;
  g.heat *= 0.6;
  note(g.log, [w.year, `Soldiers of ${P(p)} find a warm fire and nobody at it`], 30);
}
function exposed(w: World, g: Gang, p: Polity) {
  delete g.bought[p.id];
  g.heat = clamp(g.heat + 0.35);
  p.legit = clamp(p.legit - 0.05, 0.02, 1);
  const party = w.courts?.[p.id]?.parties.find(q => q.kind === 'house' || q.kind === 'merchants');
  ev(
    w,
    'state',
    g.men > SIZE.company ? 1 : 0,
    fresh(w, [
      `An account book is found in ${nearCity(w, g.cell)}. Half the judges of ${P(p)} are in it, with what ${O(g)} paid each of them. The honest half is insulted by the sums`,
      `It comes out that ${party ? the(kinName(party)) : 'the chief of the watch'} of ${P(p)} has lived off ${O(g)} for years. ${p.ruler.name} is shocked, twice, the second time in public`,
    ]),
    g.cell,
  );
}
function finish(w: World, g: Gang, how: string) {
  g.died = w.year;
  g.how = how;
  note(g.log, [w.year, how.charAt(0).toUpperCase() + how.slice(1)], 30);
}
/** Somebody else has the chair, if there is somebody. */
function follow(w: World, g: Gang, how: string): boolean {
  g.past.push({ name: g.boss.name, to: w.year, how });
  if (g.men < 0.6 || chance(w, 0.25)) return false;
  g.boss = person(w, g.cul, 24 + rint(w, 20));
  g.alias = byname(w, g.cell);
  g.men *= 0.75;
  g.heat *= 0.7;
  note(g.log, [w.year, `${g.boss.name}, called ${g.alias}, ${manner(g.boss)}, takes over`], 30);
  return true;
}
function caught(w: World, g: Gang, p: Polity) {
  const name = `${g.boss.name}, called ${g.alias},`;
  const loud = g.men > SIZE.company ? 1 : 0;
  // A crown at war has a use for people who own ships and do not mind.
  if ((g.lines.includes('sea') || g.lines.includes('road')) && p.wars && chance(w, 0.5)) {
    const foe = [...p.relto.keys()]
      .map(q => w.pol[q])
      .find(q => !q.died && q.wars && relOf(p, q.id).gr > 0.2);
    ev(
      w,
      'war',
      Math.max(1, loud),
      `${name} of ${O(g)} is brought before ${p.ruler.name} in chains, and leaves with a letter that says all of it was legal. ${foe ? `It is only legal towards ${P(foe)}` : 'It is legal from now on, against the right people'}`,
      g.cell,
    );
    note(g.log, [w.year, `${P(p)} gives them a letter and a flag`], 30);
    p.hired = w.year + 8;
    g.heat = 0;
    g.bought[p.id] = w.year;
    return;
  }
  const how = `hanged by ${P(p)}`;
  const last = fresh(w, [
    'The crowd is larger than at the last coronation, and quieter',
    'Somebody has paid for a good coat, and nobody says who',
    'There is a song about it before the rope is taken down',
    'The last words are a list of the officials who were paid. The drums begin at the third name',
    `The hangman asks for forgiveness, as is usual, and is given the address of a ${LINES[g.lines[0]].one} who owes money`,
    'Pickpockets do very well in the crowd',
    `${g.boss.fem ? 'She' : 'He'} corrects the spelling on the sentence before signing it`,
    'Half the town is glad. The other half used to be able to borrow money',
    'It takes two tries, and the second is not popular',
    'The rope is sold by the inch afterwards, about forty yards of it',
  ]);
  ev(
    w,
    'city',
    loud,
    `${name} the head of ${O(g)}, is hanged ${w.city[g.cell] ? 'in' : 'near'} ${nearCity(w, g.cell)}. ${last}`,
    g.cell,
  );
  p.legit = clamp(p.legit + 0.02);
  if (!follow(w, g, how)) {
    finish(w, g, `Broken up after ${g.past[g.past.length - 1].name} was hanged in ${w.year}`);
  }
}
/** Most gangs are one person and some friends. When the person is gone, so are the friends. */
const scatter = (w: World, g: Gang) => {
  const last = g.past[g.past.length - 1].name;
  return fresh(w, [
    `Nobody could agree on who came after ${last}`,
    `After ${last} was gone they shared out what was left, and it came to very little each`,
    `Without ${last} it was only work, and they went home`,
    `The three who wanted the place of ${last} met to talk about it. None of them came back`,
  ]);
};
/** Two gangs in one town are one too many. */
function turf(w: World, g: Gang) {
  if (g.feud) {
    const o = w.gangs![g.feud.with - 1];
    if (o.died) {
      delete g.feud;
      return;
    }
    const lost = 0.06 * (g.men + o.men) * rnd(w);
    g.feud.dead += lost * 100;
    g.men = Math.max(0.05, g.men - lost * (o.men / (g.men + o.men)));
    o.men = Math.max(0.05, o.men - lost * (g.men / (g.men + o.men)));
    if (w.year - g.feud.since < 3 || !chance(w, 0.25)) return;
    const [won, gone] = g.men * (0.5 + g.boss.wile) > o.men * (0.5 + o.boss.wile) ? [g, o] : [o, g];
    const dead = Math.max(3, Math.round(g.feud.dead));
    const y = w.year - g.feud.since;
    delete g.feud;
    delete o.feud;
    for (const id of Object.keys(gone.towns)) {
      won.towns[+id] = Math.max(won.towns[+id] ?? 0, gone.towns[+id] * 0.7);
    }
    won.men += gone.men * 0.4;
    for (const k of gone.lines) if (!won.lines.includes(k) && won.lines.length < 6) won.lines.push(k);
    const big = won.men > SIZE.company;
    ev(
      w,
      'city',
      big ? 1 : 0,
      fresh(w, [
        `After ${y} years and ${dead} funerals ${O(won)} have the streets that ${O(gone)} had. ${gone.boss.name} is invited to talk about it, and is not seen again`,
        `${O(gone)} and ${O(won)} meet for a dinner to make peace. ${O(won)} pay for the dinner, and for the ${Math.min(dead, 40)} coffins`,
      ]),
      won.cell,
    );
    finish(w, gone, `Swallowed by ${O(won)} in ${w.year}`);
    return;
  }
  for (const id of Object.keys(g.towns)) {
    const o = gangsIn(w, +id).find(q => q !== g && !q.feud);
    if (!o || g.towns[+id] + o.towns[+id] < 0.5 || !chance(w, 0.12 * (g.boss.amb + o.boss.amb))) continue;
    g.feud = { with: o.id, since: w.year, dead: 0 };
    o.feud = { with: g.id, since: w.year, dead: 0 };
    const c = w.cities[+id];
    note(g.log, [w.year, `War with ${O(o)} over ${V(c)}`], 30);
    note(o.log, [w.year, `War with ${O(g)} over ${V(c)}`], 30);
    ev(
      w,
      'city',
      g.men + o.men > SIZE.company ? 1 : 0,
      `A barber in ${V(c)} pays ${O(g)} for the month, and then ${O(o)} come to collect. The barber is not the one who suffers for it. By autumn people do not go out after dark`,
      c.cell,
    );
    return;
  }
}
/** Somebody has left a name and a purse. It has to be somebody who hates and somebody who can pay. */
function contract(w: World, g: Gang) {
  if (!g.lines.includes('knives') || !chance(w, 0.018 * clamp(g.men / 4) * num(w, 'outlaws.knives'))) return;
  const jobs: { mark: Polity; from: string; hate: number }[] = [];
  for (const id of new Set(Object.keys(g.towns).map(t => w.own[w.cities[+t].cell]))) {
    const p = w.pol[id];
    if (!id || p.died || p.ruler.beast !== undefined || p.ruler.mind !== undefined) continue;
    for (const f of w.courts?.[id]?.parties ?? []) {
      if (f.mood < -0.3) jobs.push({ mark: p, from: the(kinName(f)), hate: -f.mood * f.power * 3 });
    }
    for (const [q, r] of p.relto) {
      if (r.gr > 0.35 && !w.pol[q].died) jobs.push({ mark: w.pol[q], from: P(p), hate: r.gr });
    }
  }
  const job = wpick(w, jobs, j => j.hate);
  if (!job || job.mark.died) return;
  const p = job.mark;
  const r = p.ruler.name;
  g.gold += 4;
  if (chance(w, 0.35 + 0.4 * g.boss.wile - 0.3 * p.ruler.stew)) {
    ev(
      w,
      'ruler',
      p.cells > 60 ? 2 : 1,
      fresh(w, [
        `${r} of ${P(p)} is found in a locked room, dead, with the window shut. ${O(g)} send a wreath. It had been paid for by ${job.from}, but that is not on the card`,
        `The new cook at the palace of ${P(p)} is very good, and gone by morning. So is ${r}. In certain cellars people know that ${job.from} paid ${O(g)} for it`,
        `${r} of ${P(p)} falls from a horse that has never thrown anybody. The strap was cut, very neatly. ${O(g)} did it and ${job.from} paid, and the saddler hangs for it`,
        `${r} of ${P(p)} is stabbed on the steps of a temple by a beggar who does not run. The beggar’s children have a house now. ${O(g)} bought it for them, with money from ${job.from}`,
        `${r} of ${P(p)} drinks to the health of a guest, and the guest does not drink. ${O(g)} are thanked by ${job.from}, in coin`,
      ]),
      p.cap,
    );
    note(g.log, [w.year, `${r} of ${P(p)}, for ${job.from}. Paid in full`], 30);
    life(w, p, 'murdered by somebody who was paid for it');
    return;
  }
  g.heat = clamp(g.heat + 0.5);
  note(g.log, [w.year, `${r} of ${P(p)} wakes up too early`], 30);
  ev(
    w,
    'ruler',
    p.cells > 60 ? 1 : 0,
    `${r} of ${P(p)} cannot sleep, gets up for a glass of water, and finds somebody from ${O(g)} behind the curtain. The somebody talks. ${job.from} had paid half in advance`,
    p.cap,
  );
}
/** Where nobody rules any more, the one who collects may as well be called king. */
function throne(w: World, g: Gang) {
  const o = w.own[g.cell];
  if (!o || g.men < SIZE.company || !chance(w, 0.03 * g.boss.amb)) return;
  const p = w.pol[o];
  if (g.cell === p.cap || p.cells < 24 || w.ctl[g.cell] > 0.45) return;
  const here: number[] = [];
  const seen = new Set([g.cell]);
  const ring = [g.cell];
  while (ring.length && here.length < 14) {
    const i = ring.shift()!;
    here.push(i);
    for (let d = 0; d < 8; d++) {
      const j = w.m.nb[i * 8 + d];
      if (j < 0 || seen.has(j) || w.own[j] !== o || j === p.cap || w.ctl[j] > 0.55) continue;
      seen.add(j);
      ring.push(j);
    }
  }
  if (here.length < 7) return;
  const n = secede(w, p, here, g.cell, `Taken by ${g.name}, who had been collecting there for years`);
  const r = newRuler(w, g.cul, n.dyn, w.year - g.boss.born);
  houseFalls(w, n.dyn, n.id);
  n.dyn = newDyn(w, g.cul, n.id, g.boss.name);
  n.ruler = { ...r, name: g.boss.name, fem: g.boss.fem, born: g.boss.born, amb: g.boss.amb, dyn: n.dyn };
  n.gold += g.gold;
  ev(
    w,
    'state',
    2,
    `${g.boss.name}, called ${g.alias}, has been collecting taxes around ${nearCity(w, g.cell)} for ${w.year - g.born} years, and now calls them that. ${O(g)} are the government of ${P(n)}${monarchic(n.gov) ? ', and there is a crown, bought from an honest jeweller' : ''}`,
    g.cell,
  );
  finish(w, g, `Became the government of ${P(n)} in ${w.year}`);
}
export function outlaws(w: World) {
  const at = traffic(w);
  temptation(w, at);
  for (const g of gangs(w)) {
    if (g.died) continue;
    if (!w.m.land[g.cell]) {
      finish(w, g, 'Lost to the sea, with everything they had taken');
      continue;
    }
    work(w, g, at);
    if ((w.year + g.id) % 2 === 0) invest(w, g, at);
    turf(w, g);
    if (g.died) continue;
    contract(w, g);
    hunt(w, g);
    if (g.died) continue;
    if (chance(w, mortal(w, g.boss) + 0.012)) {
      const how = chance(w, 0.5) ? 'killed by a friend' : 'died in bed, to general surprise';
      if (!follow(w, g, how)) {
        finish(w, g, scatter(w, g));
      }
    } else if (g.men < 0.12 && w.year - g.born > 6) finish(w, g, 'The last of them found honest work');
    else throne(w, g);
  }
  // Those who are long gone and never mattered are forgotten, but keep their number.
  if (w.year % 50 === 0) {
    for (const g of w.gangs ?? []) if (g.died && g.most < 3) g.log.length = Math.min(g.log.length, 3);
  }
}
/** What a town pays to people who are not the crown: for its page. */
export const shareOf = (g: Gang, c: City) => g.towns[c.id] ?? 0;
