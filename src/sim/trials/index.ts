// Trials. A realm has laws (see statutes.ts), and now and then somebody stands before a court because of one. The world
// knows whether they did it. The court only knows what it is told, by people who saw little, wanted something or were
// asked the wrong way. A judge can be bought, a stranger is believed less, and what is said in pain counts where the law
// says that it does. A wrong verdict may come out after years. Then the law itself is looked at again, so that a realm can
// end torture, or the death penalty, over one name.
import { P, V, ev, fresh, know, upper, woven } from '../core';
import { clamp } from '../dmath';
import { manner, person, type Person } from '../nobles';
import { chance, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { PAINS, amend, codeAt, painOf, type Code } from '../statutes';
import { SUBJECTS } from '../subjects';
import { TK } from '../tech';
import type { City, Polity, World } from '../types';
import { AGAINST, FOR, REVEALED, UPROAR, WHY_NOT, amends, condemned, freed, hints, opened, tradesIn } from './told';

export type Court = 'elders' | 'ruler' | 'priests' | 'judges' | 'jury';
export interface Case {
  id: number;
  y: number;
  town: number;
  pol: number;
  /** Which law it is about, as a place in SUBJECTS. */ law: number;
  who: Person;
  /** "a baker", or whom they lead or work for. */ trade: string;
  /** The gang they belong to, or the band of workers they lead. */ gang?: number;
  band?: true;
  /** From another people than the one that rules. */ stranger?: true;
  /** Did they do it? Only the world knows. */ did: boolean;
  /** Why they are accused if they did not. */ why?: string;
  court: Court;
  judge: string;
  /** What was heard, and whether it speaks against them. */ heard: { s: string; against: boolean }[];
  /** They confessed because it hurt. */ pain?: true;
  /** Who paid the judge. */ paid?: string;
  end?: { y: number; guilty: boolean; pain: number };
  /** The year the truth came out, and what was said. */ out?: { y: number; s: string };
  /** What changed in the law because of it. */ after?: { y: number; s: string }[];
}
export interface Trials {
  next: number;
  all: Case[];
}
const LAW = {
  /** Chance a year in a town of middling size that a case is worth telling. */ begins: 0.0011,
  /** Smallest town with a court that others hear of, in thousands. */ town: 4,
  /** Of those accused, how many did it. */ did: 0.62,
  /** What each thing heard does to the verdict, and what a confession does. */ hint: 0.16,
  pain: 0.34,
  stranger: 0.13,
  /** Chance a year that a wrong verdict comes out, more where there is science. */ out: 0.022,
  known: 0.02,
  /** Years after which nobody is left to say it. */ gone: 55,
  /** Cases that are remembered. */ kept: 160,
};
export const refer = (c: Case) => `[[k${c.id}|the case of ${c.who.name}]]`;
const cased = (c: Case) => SUBJECTS[c.law];
const stance = (code: Code, key: string): string => {
  const k = SUBJECTS.findIndex(s => s.key === key);
  const l = code.laws[k];
  return l ? SUBJECTS[k].stances[l[0]].key : '';
};
/** What the law asks for today, for what this case is about. */
function priceOf(code: Code, c: Case): number {
  const l = code.laws[c.law];
  return l ? l[1] : 0;
}
/** What people are likely to be charged with here, by the laws that run here and by what is wrong in the town. */
function charges(w: World, c: City, code: Code): [number, number][] {
  const i = c.cell;
  const hungry = clamp(1 - (c.civic?.food ?? 1));
  const gap = c.gap ?? 0.2;
  const angry = w.unrest[i];
  const mixed = w.mix[i] ?? 0;
  const more: Record<string, number> = {
    theft: 1 + hungry * 4 + gap * 2,
    debt: 0.4 + gap * 3,
    poor: 0.3 + gap * 2 + hungry,
    hunting: 0.4 + hungry * 2,
    weights: 0.4 + c.trade * 0.02,
    tariff: 0.3 + c.trade * 0.03,
    coin: 0.3 + c.trade * 0.02,
    speech: 0.3 + angry * 4,
    printing: 0.3 + angry * 3,
    treason: angry * 3,
    heresy: 0.3 + mixed * 3,
    leaving: 0.3 + mixed,
    strangers: mixed * 2,
    murder: 1.6 + (c.civic?.crime ?? 0) * 3,
  };
  const out: [number, number][] = [];
  SUBJECTS.forEach((s, k) => {
    const l = code.laws[k];
    if (!l || !l[1] || !s.deed || !s.stances[l[0]].crime) return;
    // Where killing is a matter between families, no court is asked.
    if (s.stances[l[0]].key === 'feud') return;
    // Nobody tells stories about a small fine.
    out.push([k, (more[s.key] ?? 0.35) * (0.15 + 1.6 * PAINS[l[1]].at)]);
  });
  return out;
}
function judgeOf(w: World, c: City, p: Polity, court: Court, who: string): string {
  const one = () => {
    const a = person(w, w.cul[c.cell], 45 + rint(w, 25)).name;
    return a === who ? person(w, w.cul[c.cell], 60).name : a;
  };
  if (court === 'ruler') return p.ruler.name;
  if (court === 'jury') return 'the jury';
  if (court === 'priests') return `the priest ${one()}`;
  if (court === 'elders') return `old ${one()}`;
  return `Judge ${one()}`;
}
/** Somebody is accused. */
function begin(w: World, c: City, p: Polity, code: Code) {
  const charge = wpick(w, charges(w, c, code), q => q[1])?.[0];
  if (charge === undefined) return;
  const s = SUBJECTS[charge];
  const mixed = w.mix[c.cell] > 0.08 && chance(w, 0.35);
  const people = mixed ? w.cul2[c.cell] || w.cul[c.cell] : w.cul[c.cell];
  let who = person(w, people);
  // Nobody can follow a case in which the accused is called like the ruler who judges it.
  for (let k = 0; k < 4 && who.name === p.ruler.name; k++) who = person(w, people);
  const it: Case = {
    id: w.trials!.next++,
    y: w.year,
    town: c.id,
    pol: p.id,
    law: charge,
    who,
    trade: pick(w, tradesIn(w, c)),
    did: chance(w, LAW.did * num(w, 'trials.did')),
    court: (stance(code, 'courts') || 'elders') as Court,
    judge: '',
    heard: [],
  };
  if (who.cul !== p.cul) it.stranger = true;
  const gang = (w.gangs ?? []).find(g => g && !g.died && g.towns[c.id]);
  if (['theft', 'tariff', 'coin', 'murder'].includes(s.key) && gang && chance(w, 0.5)) {
    it.gang = gang.id;
    it.trade = `known to work for [[o${gang.id}|${gang.name}]]`;
  }
  // Whoever led a strike that was lost is remembered by the other side.
  if (['speech', 'printing', 'treason', 'guilds'].includes(s.key) && c.band && c.band.lost > 0) {
    it.who = c.band.head;
    it.band = true;
    it.trade = `the head of ${c.band.name}`;
    it.did = chance(w, 0.3);
  }
  if (!it.did) {
    const why = it.band ? 'box' : it.stranger && chance(w, 0.6) ? 'stranger' : pick(w, ['other', 'grudge', 'hurry'] as const);
    it.why = pick(w, WHY_NOT[why]);
  }
  it.judge = judgeOf(w, c, p, it.court, it.who.name);
  listen(w, c, it, code);
  w.trials!.all.push(it);
  const line = woven(w, ...opened(it.who.name, it.trade, V(c), s.deed!, it.judge, refer(it)));
  ev(w, 'city', 0, upper(line), c.cell);
}
/** What the court is told. The guilty leave more behind them, but not always, and the others are unlucky. */
function listen(w: World, c: City, it: Case, code: Code) {
  const bad = hints(w, c, AGAINST);
  const good = hints(w, c, FOR);
  const n = 2 + rint(w, 3);
  for (let k = 0; k < n; k++) {
    const against = chance(w, it.did ? 0.72 : 0.42);
    const list = (against ? bad : good).filter(h => !it.heard.some(q => q.s === h.s(it.who.name)));
    if (list.length) it.heard.push({ s: pick(w, list).s(it.who.name), against });
  }
  if (stance(code, 'torture') === 'allowed' && chance(w, 0.45)) {
    it.pain = true;
    it.heard.push({ s: `${it.who.name} has confessed. It took two nights, and the one who asked has had practice`, against: true });
  }
  const polite = stance(code, 'bribes') === 'gift';
  const rich = it.gang !== undefined ? 0.35 : (c.gap ?? 0.2) * 0.3;
  if (it.court !== 'jury' && chance(w, rich * (polite ? 1 : 0.35) * num(w, 'trials.paid'))) {
    it.paid = it.gang !== undefined ? w.gangs!.find(g => g?.id === it.gang)!.name : `the family of ${it.who.name}`;
  }
}
/** The verdict. */
function judge(w: World, it: Case) {
  const c = w.cities[it.town];
  const p = w.pol[w.own[c.cell]];
  const code = codeAt(w, c.cell);
  const l = code?.laws[it.law];
  if (c.dead || !p || !code || !l || !l[1]) {
    // The town or the law is gone, and the door of the cell stands open.
    it.end = { y: w.year, guilty: false, pain: 0 };
    return;
  }
  const points = it.heard.reduce((a, h) => a + (h.against ? 1 : -1), 0) - (it.pain ? 1 : 0);
  const sure =
    0.5 +
    points * LAW.hint +
    (it.pain ? LAW.pain : 0) +
    (it.stranger ? LAW.stranger * (it.court === 'jury' ? 1.4 : 1) : 0) +
    (it.band ? 0.2 : 0) +
    (it.court === 'ruler' ? (p.ruler.mad ? 0.25 : p.ruler.mart * 0.1) : 0) -
    (it.court === 'judges' ? 0.06 : 0);
  const guilty = !it.paid && chance(w, clamp(sure, 0.04, 0.97));
  it.end = { y: w.year, guilty, pain: guilty ? l[1] : 0 };
  const s = cased(it);
  // The street has heard the same as the court, and makes up its own mind.
  const odd = guilty ? points <= 0 : points >= 2;
  const uproar = odd && chance(w, 0.6);
  if (uproar) w.unrest[c.cell] = clamp(w.unrest[c.cell] + 0.08);
  const says = guilty
    ? condemned(it.who.name, V(c), painOf(w, l[1]), s.deed!, it.judge, Math.max(PAINS[l[1]].at, s.grave))
    : freed(it.who.name, V(c), s.deed!, it.judge);
  ev(w, 'city', uproar && c.pop > 60 ? 1 : 0, upper(fresh(w, says)) + (uproar ? fresh(w, UPROAR) : ''), c.cell);
  if (guilty && PAINS[l[1]].at >= 1 && it.band && c.band?.head.name === it.who.name) {
    c.band.dead++;
    c.band.strong = clamp(c.band.strong + 0.1);
    c.band.head = person(w, w.cul[c.cell]);
    c.band.log.push([w.year, `The court killed ${it.who.name}. ${c.band.head.name} took the box`]);
  }
  if (uproar && !guilty) harder(w, p, code, it);
}
/** Somebody everybody thinks guilty has walked free, and the realm writes a heavier number into its book. */
function harder(w: World, p: Polity, code: Code, it: Case) {
  if (!chance(w, 0.35 * num(w, 'trials.change'))) return;
  const s = cased(it);
  if (amend(w, p, code, s.key, '', 0.14, `${it.who.name} had walked free in ${it.y}, and nobody had liked it`)) {
    changed(w, p, it, `The punishment for ${s.deed} was made heavier: ${painOf(w, priceOf(code, it))}`);
  }
}
function changed(w: World, p: Polity, it: Case, s: string) {
  (it.after ??= []).push({ y: w.year, s });
  const news = fresh(w, [
    `The name in ${refer(it)} is not said when the council of ${P(p)} meets, and everybody hears it`,
    `Because of ${refer(it)} the law changes in ${P(p)}`,
    `${P(p)} takes down its book of laws, and nobody has to say that it is about ${refer(it)}`,
    `What began with ${refer(it)} ends in the council of ${P(p)}`,
  ]);
  ev(w, 'state', p.cells > 60 ? 1 : 0, `${upper(news)}. ${s}`, p.cap);
}
/** A wrong verdict may still come out. Then everybody asks how that could happen, and sometimes the law is the answer. */
function surface(w: World, it: Case) {
  const age = w.year - it.end!.y;
  const c = w.cities[it.town];
  if (age < 1 || age > LAW.gone || c.dead) return;
  const learned = know(w, c.cell, TK.science) ? LAW.known : 0;
  if (!chance(w, (LAW.out + learned) * num(w, 'trials.out'))) return;
  const p = w.pol[w.own[c.cell]];
  const dead = PAINS[it.end!.pain].at >= 1;
  const held = /prison/.test(painOf(w, it.end!.pain)) ? age : 0;
  const by = person(w, w.cul[c.cell], 50 + rint(w, 20)).name;
  const how = pick(w, REVEALED.filter(q => !q.needs || know(w, c.cell, TK[q.needs])));
  const s = how.s(it.who.name, V(c), by);
  it.out = { y: w.year, s };
  w.unrest[c.cell] = clamp(w.unrest[c.cell] + 0.1);
  if (p) p.legit = clamp(p.legit - 0.02);
  const alive = !dead && w.year - it.who.born < 80;
  ev(w, 'city', dead || held > 9 ? 1 : 0, `${upper(s)}${fresh(w, amends(!alive, alive ? held : 0))}`, c.cell);
  const code = p && codeAt(w, c.cell);
  if (code) learn(w, p, code, it, dead);
}
/** What a realm takes from having been wrong: the thing that made it go wrong is forbidden, or the price is lowered. */
function learn(w: World, p: Polity, code: Code, it: Case, dead: boolean) {
  const luck = num(w, 'trials.change');
  const name = it.who.name;
  if (it.pain && stance(code, 'torture') === 'allowed' && chance(w, 0.5 * luck)) {
    if (amend(w, p, code, 'torture', 'barred', 0, `${name} had confessed in ${it.y} to what somebody else had done`)) {
      return changed(w, p, it, 'What is said in pain does not count any more');
    }
  }
  if (dead && stance(code, 'death') !== 'none' && know(w, p.cap, TK.enlighten) && chance(w, 0.35 * luck)) {
    if (amend(w, p, code, 'death', 'none', 0, `${name} had been put to death for nothing, and could not be asked again`)) {
      return changed(w, p, it, 'The state kills nobody any more');
    }
  }
  const s = cased(it);
  // Nobody lets killers off because one of them was not one.
  const steep = PAINS[priceOf(code, it)].at > s.grave * 0.6;
  if (steep && chance(w, 0.4 * luck) && amend(w, p, code, s.key, '', -0.16, `${name} had been punished for it in ${it.y}, and had not done it`)) {
    changed(w, p, it, `The punishment for ${s.deed} was made lighter: ${painOf(w, priceOf(code, it))}`);
  }
}
/** The small and settled cases are forgotten first. */
function tidy(w: World) {
  const t = w.trials!;
  if (t.all.length <= LAW.kept) return;
  const worth = (c: Case) =>
    (c.after ? 4 : 0) + (c.out ? 3 : 0) + (c.paid ? 1 : 0) + (c.end ? (c.end.guilty === c.did ? 0 : 2) : 9) + c.y / (w.year + 1);
  const gone = new Set([...t.all].sort((a, b) => worth(a) - worth(b) || a.id - b.id).slice(0, 20));
  t.all = t.all.filter(c => !gone.has(c));
}
export function trials(w: World) {
  const t = (w.trials ??= { next: 1, all: [] });
  for (const it of t.all) {
    if (!it.end) judge(w, it);
    else if (it.end.guilty && !it.did && !it.out) surface(w, it);
  }
  for (const c of w.cities) {
    if (!c || c.dead || c.pop < LAW.town || !w.own[c.cell]) continue;
    const size = Math.min(2.5, 0.6 + c.pop / 80);
    if (!chance(w, LAW.begins * size * (0.7 + (c.civic?.crime ?? 0)) * num(w, 'trials.often'))) continue;
    const code = codeAt(w, c.cell);
    if (code) begin(w, c, w.pol[w.own[c.cell]], code);
  }
  tidy(w);
}
/** What a person of the time would have said about the accused. */
export const looks = (c: Case) => manner(c.who);
