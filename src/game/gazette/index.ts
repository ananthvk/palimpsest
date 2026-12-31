// The news of the day in one town: a crier in the square, a notice on the wall, a printed sheet, a newspaper, a feed. The
// facts are read off the world. Who rules decides how far they are bent, and the reader can turn the page over and see
// what is really the case.
import { P, V, know, upper } from '../../sim/core';
import { hash, hash01 } from '../../sim/rng';
import { personName } from '../../sim/language';
import { isReal } from '../../sim/real';
import { CALLINGS } from '../../sim/lives/callings';
import { openCallings } from '../../sim/lives/work';
import { TK } from '../../sim/tech';
import type { City, Polity, World } from '../../sim/types';
import type { Desk, GazetteD, Item, Medium } from './kinds';
import { QUIET, STORIES } from './stories';

export type { GazetteD, Item, Medium } from './kinds';

const MOST = 6;
const PAPERS = ['Courier', 'Lantern', 'Witness', 'Post', 'Bell', 'Observer', 'Ledger', 'Morning', 'Trumpet', 'Mirror', 'Needle', 'Weathercock'];

function mediumOf(w: World, c: City): Medium {
  const at = (t: number) => know(w, c.cell, t);
  if (at(TK.computers)) return 'net';
  if (at(TK.steam)) return 'paper';
  if (at(TK.printing)) return 'sheet';
  return at(TK.writing) ? 'wall' : 'crier';
}
/** How freely people may write, and the reason. */
function freedom(w: World, p: Polity): [number, string] {
  const rule = p.rule;
  let free = p.gov === 'republic' ? 0.7 : p.gov === 'city-state' ? 0.55 : p.gov === 'union' ? 0.6 : 0.3;
  let why = 'Nobody has forbidden the truth, but the ruler reads too';
  if (rule && ['vote', 'lot', 'exam'].includes(rule.how)) free += 0.2;
  if (rule?.owns === 'state' || p.gov === 'theocracy') free -= 0.2;
  if (free > 0.6) why = 'People here choose who rules them, and want to know what they chose';
  if (p.wars) {
    free -= 0.2;
    why = 'There is a war, and bad news is counted as help for the enemy';
  }
  if (p.one) {
    free -= 0.15;
    why = 'Those who want one people also want one opinion';
  }
  if (p.ruler.mad || p.ruler.vice === 'pride' || p.ruler.vice === 'wrath') {
    free -= 0.2;
    why = `${p.ruler.name} takes criticism badly`;
  }
  if (p.ruler.virtue === 'humility' || p.ruler.virtue === 'patience') {
    free += 0.15;
    if (free > 0.4) why = `${p.ruler.name} can bear to be laughed at`;
  }
  return [Math.max(0.03, Math.min(0.97, free)), why];
}
/** Chance that depends only on the town, the year and the question, so that the page is the same each time it is opened. */
const luck = (d: { w: World; c: City }, n: number) => hash01(d.c.id, d.w.year, n);
const choose = <T>(d: Desk, list: T[], n: number): T => list[hash(d.c.id, d.w.year, n) % list.length];

function nameOf(d: Desk): [string, string] {
  const { c, p, medium, free } = d;
  if (medium === 'crier') return [`The crier of ${c.name}`, 'Stands on a barrel, has a bell, is paid by the word'];
  if (medium === 'wall') return [`On the wall of ${c.name}`, 'Written by hand, and read aloud to the others'];
  const noun = PAPERS[hash(c.id, 5, 71) % PAPERS.length];
  if (free < 0.25) {
    return medium === 'net'
      ? [`${p.adj} One`, 'The only channel you need. There are no others']
      : [`The ${p.adj} Truth`, `Read before printing by the office of ${p.ruler.name}`];
  }
  const by = free > 0.65 ? 'Belongs to its readers, who write in about that' : 'Belongs to a merchant who knows people';
  return medium === 'net' ? [`${c.name} Now`, by] : [`The ${c.name} ${noun}`, by];
}
function news(d: Desk): Item[] {
  const all = Object.entries(STORIES)
    .map(([key, s]) => ({ key, s, size: s.size(d) }))
    .filter(q => q.size > 0.1)
    .sort((a, b) => b.size - a.size)
    .slice(0, d.medium === 'crier' ? 3 : MOST);
  const items = all.map(({ key, s }, n): Item => {
    const bent = luck(d, 10 + n) > d.free;
    const [loyalHead, plainHead] = s.head(d);
    const [loyal, plain] = s.body(d);
    const truth = upper(choose(d, plain, 30 + n));
    return {
      key,
      head: upper(choose(d, bent ? loyalHead : plainHead, 20 + n)),
      says: bent ? upper(choose(d, loyal, 30 + n)) : truth,
      truth,
      bent,
      at: s.at?.(d) ?? d.p.cap,
    };
  });
  if (items.length < 2) {
    const [head, says] = choose(d, QUIET, 50);
    items.push({ key: 'quiet', head, says, truth: says, bent: false, at: d.c.cell });
  }
  return items;
}
/** Small notices. They are about ordinary people, who exist only here, and about work that the town really has. */
function notices(d: Desk): string[] {
  const { w, c } = d;
  const lang = w.cultures[w.cul[c.cell]].lang;
  // Names are made with dice of their own, so that reading the news does not change the world.
  const dice = { rng: hash(c.id, w.year, 3) };
  const name = () => personName(dice, w.langs, lang, false);
  const work = openCallings(w, c.cell).open.filter(
    k => k !== 'thief' && k !== 'soldier' && !CALLINGS[k as keyof typeof CALLINGS].name.includes('{'),
  );
  const trade = work.length ? CALLINGS[work[hash(c.id, w.year, 61) % work.length] as keyof typeof CALLINGS] : null;
  const food = c.civic?.food ?? 1;
  const all = [
    ...(trade ? [`Wanted: ${trade.name}, sober. Ask for ${name()}`] : []),
    `Lost near the ${c.civic?.built.bridge ? 'bridge' : c.civic?.built.market ? 'covered market' : 'gate'}: one glove. The finder may have the other`,
    `${name()} no longer answers for the debts of ${name()}`,
    `Married: ${name()} and ${name()}, against advice`,
    food < 0.9 ? `Will exchange a good winter coat for flour. ${name()}` : `For sale: a goat. Reasons will be given after the sale. ${name()}`,
    `${name()} thanks everybody who came to the funeral, and asks for the return of the chairs`,
    ...(w.wars && d.p.wars ? [`${name()}, gone to the war: your mother has moved to the house behind the well`] : []),
    `Lessons in ${c.civic?.built.school ? 'reading, sums and looking busy' : 'whistling'}. ${name()}`,
  ];
  const from = hash(c.id, w.year, 62);
  return Array.from({ length: Math.min(4, all.length) }, (_, k) => all[(from + k * 3) % all.length]).filter(
    (s, k, l) => l.indexOf(s) === k,
  );
}
/** Prices in words, against a usual year. */
function prices({ c }: Desk): [string, string][] {
  const s = c.civic;
  if (!s) return [];
  const word = (have: number) => (have < 0.6 ? 'four times the usual' : have < 0.85 ? 'double' : have < 1.05 ? 'dear' : have < 1.5 ? 'as usual' : 'cheap');
  return [
    ['Bread', word(s.food)],
    ['Water', word(s.water)],
    ['Firewood and fuel', word(s.fuel)],
  ];
}
/** The news in one town this year, or nothing where nobody rules or the peoples are real. */
export function gazette(w: World, id: number): GazetteD | null {
  const c = w.cities[id];
  if (!c || c.dead || isReal(w)) return null;
  const p = w.pol[w.own[c.cell]];
  if (!w.own[c.cell] || !p || p.died) return null;
  const [free, why] = freedom(w, p);
  const medium = mediumOf(w, c);
  const d: Desk = { w, c, p, free, medium, ruler: p.ruler.name };
  const [name, motto] = nameOf(d);
  return {
    town: V(c),
    y: w.year,
    medium,
    name,
    motto,
    free,
    why: `${why}. ${upper(P(p))} decides here`,
    items: news(d),
    notices: medium === 'crier' ? [] : notices(d),
    prices: prices(d),
  };
}
