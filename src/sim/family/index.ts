// The family behind a crown: who is married to whom, whose children they are, which of them counts, and what they do to each
// other when there is something to inherit. How many may marry, what a child born outside is worth and who comes next
// follow from the customs of the ruler's people, see customs.ts. Real peoples have none of this made up for them.
import { END } from '../words/endings';
import { ailment } from '../ends';
import { somebody } from '../trades';
import { P, V, cellsOf, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { hooks } from '../hooks';
import { personName } from '../language';
import { kinName, loud, note } from '../nobles';
import { paceOf } from '../race';
import { civilWar, closeReign, crown, monarchic, newRuler } from '../realm';
import { chance, pick, rnd, wpick } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import type { Polity, Ruler, World } from '../types';
import { FORMS, OUTSIDE, customOf, rethink } from './customs';

export interface Kin {
  id: number;
  name: string;
  fem: boolean;
  born: number;
  died?: number;
  how?: string;
  /** Ambition, 0 to 1. */ amb: number;
  /** How good they would be at it, and whose child that shows. */ wit: number;
}
export interface Mate extends Kin {
  /** Where they came from, as part of a sentence. */ of: string;
  since: number;
  /** Lives in the house and is not married. */ beside?: true;
  parted?: number;
}
export interface Child extends Kin {
  /** Which of the mates is the other parent, or 0 for somebody who is not in the house. */ by: number;
  /** Who that was, when it is somebody else. */ who?: string;
  outside?: true;
  /** People know, or do not. */ hidden?: true;
  /** The one the old one likes best. */ dear?: true;
  /** Where they went, if they left. */ gone?: string;
}
export interface Family {
  /** The ruler these are the family of. */ name: string;
  from: number;
  next: number;
  mates: Mate[];
  kids: Child[];
  /** Brothers and sisters of the ruler, with the outcome of the last succession. */ sibs: Child[];
  regent?: { name: string; what: string; sib: number };
  log: [number, string][];
}
export const familyOf = (w: World, p: number): Family | undefined => w.families?.[p];
const age = (w: World, k: { born: number }, cul: number) => (w.year - k.born) / paceOf(w, cul);
const alive = <T extends Kin>(l: T[]) => l.filter(k => !k.died);
const here = (l: Child[]) => l.filter(k => !k.died && !k.gone);
const start = (w: World, p: Polity): Family => ({
  name: p.ruler.name,
  from: p.ruler.from,
  next: 1,
  mates: [],
  kids: [],
  sibs: [],
  log: [[w.year, `${p.ruler.name} comes to the throne`]],
});
const kin = (w: World, f: Family, cul: number, fem: boolean, old: number): Kin => ({
  id: f.next++,
  name: personName(w, w.langs, w.cultures[cul].lang, fem),
  fem,
  born: w.year - Math.round(old * paceOf(w, cul)),
  amb: rnd(w),
  wit: rnd(w),
});

/** Somebody with a name in the realm, though not in a noble house. Which offices there are depends on what the realm has. */
function standing(w: World, p: Polity): string {
  const can = (t: number) => know(w, p.cap, t);
  return pick(w, [
    'nobody the court had heard of',
    'the captain of the guard',
    ...(can(TK.law) ? ['a judge'] : ['an elder']),
    ...(can(TK.coinage) ? ['the keeper of the mint'] : ['a woman with forty cows']),
    ...(can(TK.universities) ? ['a professor'] : []),
    ...(w.m.coast[p.cap] ? ['a captain with two ships'] : []),
    ...(p.ruler.won > 0 ? ['a general who had been useful'] : []),
    ...(p.ruler.lost > 0 ? ['a widow of the last war'] : []),
    ...(w.religions[p.rel].folk ? [] : [`a priest of ${w.religions[p.rel].god}`]),
  ]);
}
/** Whom a ruler meets without leaving the house. */
function atCourt(w: World, p: Polity): string[] {
  const guests = [...p.relto].filter(([q, r]) => !w.pol[q].died && r.op > 0).map(([q]) => `an envoy of ${P(w.pol[q])} who stayed too long`);
  const house = (w.courts?.[p.id]?.parties ?? []).filter(q => q.kind === 'house' && q.kin).map(q => `somebody of ${kinName(q)}`);
  return [
    'somebody from the kitchens',
    p.ruler.fem ? 'a friend’s husband' : 'a friend’s wife',
    ...guests.slice(0, 2),
    ...house.slice(0, 2),
    ...(p.ruler.lost + p.ruler.won > 0 ? ['a soldier’s widow'] : []),
    ...(p.income > 5 ? ['a singer'] : []),
  ];
}
/** Where a match comes from: a crown they are tied to, a house at court, or a town with somebody memorable in it. */
function match(w: World, p: Polity, f: Family): string {
  const taken = (s: string) => f.mates.some(m => m.of === s);
  const child = p.ruler.fem ? 'son' : 'daughter';
  for (const [q, r] of p.relto) {
    const s = `a ${child} of the house that rules ${P(w.pol[q])}`;
    if (r.tie && !w.pol[q].died && !taken(s)) return s;
  }
  const party = (w.courts?.[p.id]?.parties ?? []).find(
    q => q.kind === 'house' && q.kin && !taken(`of ${kinName(q)}`),
  );
  if (party) return `of ${kinName(party)}`;
  const towns = [...cellsOf(p.id)].filter(i => w.city[i]).map(i => w.cities[w.city[i]]);
  const t = wpick(w, towns, c => c.pop);
  // Now and then somebody of standing, otherwise whoever that town has.
  const trade = !t || chance(w, 0.3) ? standing(w, p) : somebody(w, t);
  return `the ${child} of ${trade}${t ? ` in ${V(t)}` : ''}`;
}
function wed(w: World, p: Polity, f: Family) {
  const r = p.ruler;
  const form = FORMS[customOf(w, r.cul).form];
  const old = age(w, r, r.cul);
  if (old < 17 || old > 62) return;
  const wives = alive(f.mates).filter(m => !m.parted && !m.beside).length;
  const others = alive(f.mates).filter(m => m.beside).length;
  // Only a rich house fills up. The first match is a duty, and every other one costs.
  const rich = clamp(p.cells / 160);
  const room = 1 + Math.round((form.most - 1) * rich);
  const aside = Math.round((form.beside ?? 0) * rich);
  const more = wives < room ? (wives ? 0.05 : 0.3) : 0;
  const extra = others < aside ? 0.05 : 0;
  if (!chance(w, more + extra)) return;
  const beside = !more || (!!extra && wives > 0 && chance(w, 0.5));
  const of = match(w, p, f);
  const m: Mate = { ...kin(w, f, r.cul, !r.fem, clamp(old - 4 + rnd(w) * 8, 17, 45)), of, since: w.year };
  if (beside) m.beside = true;
  f.mates.push(m);
  note(
    f.log,
    [w.year, beside ? `${m.name}, ${of}, moves into the second house` : `Marries ${m.name}, ${of}`],
    24,
  );
  if (wives === 1 && loud(p)) {
    ev(
      w,
      'ruler',
      0,
      `${r.name} of ${P(p)} marries again. ${f.mates[0].name} arranges the flowers herself, and all of them are the wrong colour`.replace(
        'herself',
        f.mates[0].fem ? 'herself' : 'himself',
      ),
      p.cap,
    );
  }
}
function born(w: World, p: Polity, f: Family) {
  const r = p.ruler;
  const custom = customOf(w, r.cul);
  const young = alive(f.mates).filter(m => !m.parted && age(w, m, r.cul) < 46);
  // Children whom the court has counted get their names, and a parent who was there.
  const counted = f.kids.filter(k => !k.died && !k.outside).length;
  const fem = chance(w, 0.5);
  if (r.kids > counted) {
    const by = wpick(w, young, m => (m.beside ? 0.5 : 1));
    const k: Child = { ...kin(w, f, r.cul, fem, 0), by: by?.id ?? 0 };
    if (!by) k.who = 'a first marriage';
    k.wit = clamp(0.5 * k.wit + 0.5 * r.stew);
    f.kids.push(k);
    note(f.log, [w.year, `${k.name} is born${by ? `, a child of ${by.name}` : ''}`], 24);
    return;
  }
  const old = age(w, r, r.cul);
  if (old < 17 || old > 58 || f.kids.length > 11) return;
  const roving =
    (r.vice === 'lust' ? 3 : r.virtue === 'faithfulness' ? 0 : 1) * (custom.form === 'visits' ? 2 : 1);
  if (!chance(w, 0.012 * roving * num(w, 'family.outside'))) return;
  const share = OUTSIDE[custom.outside].share;
  const home = w.cities[w.city[p.cap]];
  const who =
    home && chance(w, 0.6)
      ? `${somebody(w, home)} in ${home.name}`
      : pick(w, atCourt(w, p));
  const k: Child = { ...kin(w, f, r.cul, fem, 0), by: 0, who, outside: true };
  if (share < 0.6 && chance(w, 0.5)) k.hidden = true;
  f.kids.push(k);
  note(
    f.log,
    [
      w.year,
      `${k.name} is born outside the marriage. The other parent is ${who}${k.hidden ? ', and it is kept quiet' : ''}`,
    ],
    24,
  );
}
/** Illness, quarrels, and secrets that come out. */
function year(w: World, p: Polity, f: Family) {
  const r = p.ruler;
  const custom = customOf(w, r.cul);
  const pace = paceOf(w, r.cul);
  for (const k of [...f.kids, ...f.sibs, ...f.mates]) {
    if (k.died) continue;
    const a = age(w, k, r.cul);
    const risk = a < 5 ? 0.03 : a < 45 ? 0.004 : a < 65 ? 0.02 : 0.09;
    if (!chance(w, (risk * (p.k1 ? 0.5 : 1)) / pace)) continue;
    k.died = w.year;
    k.how =
      a < 5
        ? 'a fever'
        : a < 45
          ? ailment(w, p, a)
          : END.oldAge;
    if (f.kids.includes(k as Child) && !(k as Child).outside) {
      r.kids = Math.max(0, r.kids - 1);
      note(f.log, [w.year, `${k.name} dies at ${Math.round(a)}, of ${k.how}`], 24);
      // Grief makes some of them careful, and some of them cruel.
      r.stew = clamp(r.stew + (k.wit - 0.5) * 0.1, 0.02, 1);
    }
  }
  const form = FORMS[custom.form];
  if (form.ends && chance(w, form.ends / 4)) {
    const m = alive(f.mates).find(q => !q.parted);
    if (m && w.year - m.since > 3) {
      m.parted = w.year;
      note(f.log, [w.year, `${m.name} and ${r.name} do not renew it. They stay friends, or say so`], 24);
    }
  }
  const secret = f.kids.find(k => k.hidden && !k.died);
  if (secret && chance(w, 0.03)) {
    delete secret.hidden;
    p.legit = clamp(p.legit - 0.03 * (1 - OUTSIDE[custom.outside].share), 0.02, 1);
    ev(
      w,
      'ruler',
      loud(p, 1),
      fresh(w, [
        `It is known now that ${secret.name}, ${Math.round(age(w, secret, r.cul))}, is a child of ${r.name} of ${P(p)} and ${secret.who}. The ears had been a hint for some time`,
        `${secret.name}, the child of ${secret.who}, walks into the court of ${P(p)} and has the face of ${r.name}. Nobody says anything, at some length`,
      ]),
      p.cap,
    );
  }
  if (!f.kids.some(k => k.dear && !k.died)) {
    const l = here(f.kids);
    const best = l.length > 1 ? wpick(w, l, k => 0.2 + k.wit) : undefined;
    if (best) best.dear = true;
  }
  rule(w, p, f);
}
/** Somebody rules for a ruler who is still a child, and may come to like it. */
function rule(w: World, p: Polity, f: Family) {
  const g = f.regent;
  if (!g) return;
  const r = p.ruler;
  if (age(w, r, r.cul) >= 16) {
    delete f.regent;
    note(f.log, [w.year, `${g.name} hands over the keys. ${r.name} rules alone`], 24);
    return;
  }
  p.legit = clamp(p.legit - 0.004, 0.02, 1);
  const uncle = f.sibs.find(k => k.id === g.sib && !k.died);
  if (!uncle || !chance(w, 0.05 * uncle.amb)) return;
  const child = r.name;
  const line = p.dyn;
  closeReign(w, p, 'was not seen again after a winter in the tower');
  crown(w, p, asRuler(w, p, uncle, line));
  p.legit = clamp(p.legit - 0.2, 0.05, 1);
  shift(w, p, f, uncle.id);
  customOf(w, r.cul).misled = clamp((customOf(w, r.cul).misled ?? 0) + 0.6);
  ev(
    w,
    'ruler',
    Math.max(1, loud(p)),
    `${child}, ${Math.round(age(w, { born: r.born }, r.cul))} years old, has not been seen since the winter. ${uncle.name}, who had been looking after ${P(p)} for the child, looks after it in person now`,
    p.cap,
  );
}
const asRuler = (w: World, p: Polity, k: Child, dyn: number): Ruler => {
  const r = newRuler(w, p.cul, dyn, Math.max(1, age(w, k, p.cul)), p.ruler);
  return {
    ...r,
    name: k.name,
    fem: k.fem,
    born: k.born,
    stew: clamp(0.4 * r.stew + 0.6 * k.wit, 0.02, 1),
    amb: k.amb,
    kids: 0,
  };
};
/** The next generation moves up: the children are brothers and sisters now. */
function shift(w: World, p: Polity, f: Family, heir: number) {
  const all = [...f.kids, ...f.sibs];
  const g = start(w, p);
  g.next = f.next;
  g.sibs = (f.kids.some(k => k.id === heir) ? f.kids : all).filter(k => k.id !== heir).slice(0, 12);
  (w.families ??= {})[p.id] = g;
  return g;
}
/** Who comes next by the custom of the land, among those who are there. */
function choose(w: World, p: Polity, f: Family): { heir: Child; passed: Child[] } | null {
  const custom = customOf(w, p.ruler.cul);
  const share = OUTSIDE[custom.outside].share;
  const lawful = here(f.kids).filter(k => !k.outside || share >= 1);
  const rest = here(f.kids).filter(k => k.outside && share < 1);
  if (custom.heirs === 'sister') {
    // The heir is not in the house of the old ruler at all.
    const fem = w.cultures[p.cul].descent === 1 ? chance(w, 0.7) : chance(w, 0.4);
    const k: Child = { ...kin(w, f, p.cul, fem, 16 + rnd(w) * 24), by: 0, who: 'a sister of the old ruler' };
    f.kids.push(k);
    return { heir: k, passed: lawful.concat(rest) };
  }
  const pool = lawful.length ? lawful : rest;
  if (!pool.length) return null;
  const line = w.cultures[p.ruler.cul].descent;
  const right = (k: Child) => (custom.heirs === 'both' || line === 2 ? 1 : k.fem === (line === 1) ? 1 : 0);
  const some = pool.some(right) ? pool.filter(right) : pool;
  const old = [...some].sort((a, b) => a.born - b.born);
  const grown = some.filter(k => age(w, k, p.ruler.cul) > 15);
  const heir =
    custom.heirs === 'youngest'
      ? old[old.length - 1]
      : custom.heirs === 'named'
        ? (some.find(k => k.dear) ?? old[0])
        : custom.heirs === 'best' && grown.length
          ? grown.reduce((a, k) => (k.amb + k.wit > a.amb + a.wit ? k : a))
          : old[0];
  return { heir, passed: here(f.kids).filter(k => k !== heir) };
}
/** How much somebody who was passed over minds, and how many would follow them. */
function grudge(w: World, p: Polity, heir: Child, k: Child): number {
  const custom = customOf(w, p.ruler.cul);
  const a = age(w, k, p.ruler.cul);
  if (a < 15 || a > 60) return 0;
  const elder = k.born < heir.born ? 0.35 : 0;
  const child = age(w, heir, p.ruler.cul) < 15 ? 0.35 : 0;
  const share = k.outside ? 0.35 + 0.5 * OUTSIDE[custom.outside].share : 1;
  const open =
    custom.heirs === 'best' ? 0.4 : custom.heirs === 'named' ? 0.15 : custom.heirs === 'eldest' ? -0.1 : 0;
  return clamp((0.75 * k.amb + elder + child + open - 0.35) * share);
}
/** Every child has a share, so the realm has as many rulers as there are grown ones. */
function divide(w: World, p: Polity, heir: Child, passed: Child[], dead: string): string[] {
  const got: string[] = [];
  for (const k of passed) {
    if (got.length > 1 || k.outside || age(w, k, p.cul) < 14 || p.cells < 26) continue;
    const n = civilWar(w, p, dead, { ...asRuler(w, p, k, p.dyn) }, true);
    if (!n) break;
    k.gone = `rules ${P(n)}`;
    got.push(`${n.ruler.name} ${P(n)}`);
  }
  if (got.length) {
    const c = customOf(w, p.cul);
    c.torn = clamp((c.torn ?? 0) + 0.35);
    ev(
      w,
      'ruler',
      Math.max(1, loud(p)),
      `The children of ${dead} share out ${P(p)}, as is right. ${heir.name} keeps the old capital, and ${got.join(', and ')}. The mapmakers ask to be paid by the border`,
      p.cap,
    );
  }
  return got;
}
/** What becomes of those who were passed over, when it does not come to a war. */
function settle(w: World, p: Polity, heir: Child, k: Child, mind: number) {
  const f = familyOf(w, p.id)!;
  if (mind > 0.45 && chance(w, 0.35)) {
    k.died = w.year;
    k.how = ailment(w, p, w.year - k.born);
    note(f.log, [w.year, `${k.name} dies of ${k.how}. ${heir.name} pays for the funeral`], 24);
    ev(
      w,
      'ruler',
      loud(p, 1),
      fresh(w, [
        `${k.name}, who had been heard to say that ${P(p)} might have been better off, dies of ${k.how}. ${heir.name} pays for the funeral, which is large`,
        `${k.name} dies of ${k.how} in the first year of ${heir.name} of ${P(p)}. Nobody at court is surprised, and everybody says so, in the same words`,
        `${heir.name} of ${P(p)} weeps for ${k.name}, who had also wanted the crown, and who has died of ${k.how}. The doctor retires to the country, young`,
        `There were two who could have had ${P(p)}. ${k.name} has died of ${k.how}. ${heir.name} sleeps well, or at least long`,
      ]),
      p.cap,
    );
    return;
  }
  if (mind > 0.3) {
    const abroad = [...p.relto].filter(([q]) => !w.pol[q].died).map(([q]) => w.pol[q]);
    const to = abroad.length ? pick(w, abroad) : null;
    k.gone = to ? `lives at the court of ${P(to)}, and writes letters` : 'lives a long way off';
    note(f.log, [w.year, `${k.name} leaves${to ? ` for ${P(to)}` : ''} in the night`], 24);
    return;
  }
  k.gone = undefined;
}
/** The throne is empty, and the family knows it. Returns the next ruler, or nothing when there is nobody of the blood. */
function succeed(w: World, p: Polity, old: Ruler): Ruler | null {
  const f = familyOf(w, p.id);
  if (!f || f.name !== old.name || f.from !== old.from) return null;
  const c = choose(w, p, f);
  if (!c) return null;
  const { heir, passed } = c;
  const r = asRuler(w, p, heir, p.dyn);
  const custom = customOf(w, old.cul);
  const minds = passed.map(k => ({ k, v: grudge(w, p, heir, k) })).sort((a, b) => b.v - a.v);
  crown(w, p, r);
  const g = shift(w, p, f, heir.id);
  if (heir.outside && OUTSIDE[custom.outside].share < 1) {
    p.legit = clamp(p.legit - 0.12, 0.05, 1);
    ev(
      w,
      'ruler',
      Math.max(1, loud(p)),
      fresh(w, [
        `${old.name} leaves no child that counts. ${r.name}, whose other parent was ${heir.who}, sits down on the throne of ${P(p)}. It is agreed that the wedding must have been forgotten`,
        `With ${old.name} dead and nobody in line, somebody in ${P(p)} remembers ${r.name}, whose other parent was ${heir.who}. A page in the marriage book turns out to have been missing`,
        `${r.name} has the nose of ${old.name}, and the mapmakers of ${P(p)} have run out of other heirs. That the other parent was ${heir.who} is not mentioned again, at least not indoors`,
      ]),
      p.cap,
    );
  }
  const young = age(w, r, r.cul);
  if (young < 15) {
    const uncle = f.sibs.find(k => !k.died && !k.gone && age(w, k, r.cul) > 18);
    const parent = f.mates.find(m => m.id === heir.by && !m.died);
    const who = uncle && (!parent || uncle.amb > 0.5) ? uncle : parent;
    if (who) {
      g.regent = {
        name: who.name,
        what:
          who === uncle ? (uncle.fem ? 'an aunt' : 'an uncle') : parent!.fem ? 'the mother' : 'the father',
        sib: who === uncle ? uncle.id : 0,
      };
      if (who === uncle && !g.sibs.includes(uncle)) g.sibs.push(uncle);
      ev(
        w,
        'ruler',
        loud(p, 1),
        fresh(w, [
          `${r.name} is ${Math.round(young)} when the crown of ${P(p)} arrives, and it slips down over the ears. ${who.name}, ${g.regent.what}, will do the ruling for now`,
          `The new ruler of ${P(p)}, ${r.name}, is ${Math.round(young)}, and asks whether it is allowed to bring the dog. ${who.name}, ${g.regent.what}, answers this and all other questions`,
          `${who.name}, ${g.regent.what}, holds the hand of ${r.name}, who is ${Math.round(young)}, all through the crowning in ${P(p)}, and does not let go of it afterwards`,
          `${P(p)} is ruled by somebody who is ${Math.round(young)} and has to be lifted onto the chair. The letters are signed by ${who.name}, ${g.regent.what}`,
        ]),
        p.cap,
      );
    }
    custom.misled = clamp((custom.misled ?? 0) + 0.2);
  }
  if (
    custom.heirs === 'shared' &&
    p.cells > 30 &&
    chance(w, 0.6 * num(w, 'family.war')) &&
    divide(w, p, heir, passed, old.name).length
  ) {
    return r;
  }
  const worst = minds[0];
  p.legit = clamp(p.legit - 0.03 - (young < 15 ? 0.1 : 0) - (worst ? worst.v * 0.08 : 0), 0.02, 1);
  const odds = worst ? (worst.v * 0.55 + (0.5 - p.legit) * 0.25) * num(w, 'family.war') : 0;
  if (p.cells > 24 && worst && worst.v > 0.12 && chance(w, odds)) {
    const n = civilWar(w, p, old.name, asRuler(w, p, worst.k, p.dyn));
    if (n) {
      worst.k.gone = `took up arms, and rules ${P(n)}`;
      custom.torn = clamp((custom.torn ?? 0) + 0.45);
      note(g.log, [w.year, `${worst.k.name} does not accept it. There is war in the house`], 24);
      return r;
    }
  }
  for (const m of minds) if (m.v > 0) settle(w, p, heir, m.k, m.v);
  return r;
}
hooks.next = succeed;

export function families(w: World) {
  const all = (w.families ??= {});
  for (const id of Object.keys(all)) if (w.pol[+id].died) delete all[+id];
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    const r = p.ruler;
    if (p.died || !monarchic(p.gov) || r.beast !== undefined || r.mind !== undefined) {
      delete all[id];
      continue;
    }
    let f = all[id];
    if (!f || f.name !== r.name || f.from !== r.from) f = all[id] = start(w, p);
    wed(w, p, f);
    born(w, p, f);
    year(w, p, f);
  }
  for (const c of w.cultures) if (c && !c.died && c.pop > 0 && (w.year + c.id * 7) % 50 === 0) rethink(w, c);
}
