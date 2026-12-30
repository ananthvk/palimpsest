// Friends and enemies. Realms that fear the same neighbour, trade on the same roads or keep the same faith bind
// themselves together, and those they bind against do the same. Everyone remembers who did not come when called.
import { chance, pick, wpick } from './rng';
import { clamp } from './dmath';
import { P, V, F, ev, fresh } from './core';
import { TK, has } from './tech';
import { INTRIGUE, loud, note, wrong } from './nobles';
import { foes, relOf } from './realm';
import type { Polity, War, World } from './types';

export type BlocKind = 'against' | 'trade' | 'faith';
export interface Bloc {
  id: number;
  name: string;
  kind: BlocKind;
  /** The realm it is sworn against. */ foe: number;
  /** The faith its members share. */ rel: number;
  members: number[];
  /** When each realm came, and when and why it left. */ roll: {
    p: number;
    from: number;
    to: number;
    how: string;
  }[];
  lead: number;
  from: number;
  to: number;
  why: string;
  terms: string[];
  end: string;
  past: [number, string][];
}
export const live = (w: World) => (w.blocs ?? []).filter(b => b && !b.to);
export const blocsOf = (w: World, p: number) => live(w).filter(b => b.members.includes(p));
const together = (w: World, a: number, b: number) =>
  live(w).some(x => x.members.includes(a) && x.members.includes(b));

// Memory: every war leaves a dated reason to hate, or to trust ------------------------------------------------------

function remember(w: World) {
  for (let k = w.wars.length - 1; k >= 0 && k > w.wars.length - 160; k--) {
    const W = w.wars[k];
    if (!W) continue;
    const A = w.pol[W.a[0]];
    const D = w.pol[W.d[0]];
    if (!A || !D || A.died || D.died) continue;
    if (W.from === w.year && W.cause !== 'independence' && W.cause !== 'succession') {
      wrong(w, D, A, `It marched on them without being asked, in the ${W.name}`, 0.02);
    } else if (W.to === w.year - 1 && W.result.includes('wins')) {
      const won = W.result.startsWith(A.name);
      const [X, L] = won ? [A, D] : [D, A];
      const took = won ? W.takenA : W.takenD;
      wrong(
        w,
        L,
        X,
        took > 1 ? `It took ${took} provinces in the ${W.name}` : `It won the ${W.name}, and says so often`,
        0.02,
      );
    }
  }
}

// Making ------------------------------------------------------------------------------------------------------------

/** Pacts that ended long ago are forgotten, so the books stay a readable length. */
const number = (w: World) => {
  const old = (w.blocs ??= []);
  if (old.length > 220) w.blocs = old.filter(b => !b.to || w.year - b.to < 300);
  return (w.blocs[w.blocs.length - 1]?.id ?? 0) + 1;
};
const seat = (w: World, p: Polity) => {
  const t = w.cities[w.city[p.cap]];
  return t ? V(t) : p.stem;
};
const NAMES: Record<BlocKind, (w: World, l: Polity, b: Bloc) => string[]> = {
  against: (w, l) => [
    `Pact of ${bare(w, l)}`,
    `${l.adj} Alliance`,
    `Oath of ${bare(w, l)}`,
    `Compact of ${l.stem}`,
    `${bare(w, l)} Entente`,
  ],
  trade: (w, l) => [
    `${bare(w, l)} Road Company`,
    `Open Harbours of ${bare(w, l)}`,
    `${l.adj} Customs Union`,
    `Toll Pact of ${bare(w, l)}`,
  ],
  faith: (w, l, b) => [
    `Banner of ${w.religions[b.rel].god}`,
    `Sworn Realms of ${w.religions[b.rel].god}`,
    `Faithful League of ${l.stem}`,
  ],
};
const bare = (w: World, p: Polity) => w.cities[w.city[p.cap]]?.name ?? p.stem;
const TERMS: Record<BlocKind, (w: World, b: Bloc) => string[]> = {
  against: (w, b) => [
    `If ${P(w.pol[b.foe])} attacks one, the others are called`,
    'Old quarrels between members are put away while it lasts',
  ],
  trade: () => ['No tolls between members', 'Old quarrels between members are put away while it lasts'],
  faith: (w, b) => [
    `All keep ${F(w.religions[b.rel])}. A ruler who leaves the faith leaves the pact`,
    'If a realm of another faith attacks one, the others are called',
  ],
};
function sign(w: World, kind: BlocKind, members: Polity[], why: string, foe = 0, rel = 0): Bloc {
  const l = members.reduce((a, b) => (b.mil > a.mil ? b : a));
  const b: Bloc = {
    id: number(w),
    name: '',
    kind,
    foe,
    rel,
    members: members.map(p => p.id),
    roll: members.map(p => ({ p: p.id, from: w.year, to: 0, how: '' })),
    lead: l.id,
    from: w.year,
    to: 0,
    why,
    terms: [],
    end: '',
    past: [],
  };
  const names = NAMES[kind](w, l, b);
  b.name = names.find(n => !w.blocs!.some(q => q.name === n)) ?? `New ${pick(w, names)}`;
  if (w.blocs!.some(q => q.name === b.name)) b.name = `${b.name} of Year ${w.year}`;
  b.terms = TERMS[kind](w, b);
  w.blocs!.push(b);
  for (const p of members) {
    for (const q of members) {
      if (p !== q) {
        const r = relOf(p, q.id);
        r.op = clamp(r.op + 0.15, -1, 1);
        r.gr *= 0.6;
      }
    }
  }
  const all =
    members.length > 2 ? `${members.length} realms, with ${P(l)} at the head,` : members.map(P).join(' and ');
  const what =
    kind === 'against'
      ? `sworn against ${P(w.pol[foe])}`
      : kind === 'trade'
        ? 'and take down the toll gates between them'
        : `for the honour of ${F(w.religions[rel])}`;
  const line = fresh(w, [
    `${all} sign the ${b.name} in ${seat(w, l)}, ${what}. ${why}`,
    `The ${b.name} is read aloud in ${seat(w, l)}: ${all} ${kind === 'trade' ? 'agree to stop charging each other for the road' : what}. ${why}`,
    `Envoys leave ${seat(w, l)} with the ${b.name} in their boots. In it ${all} stand together, ${what}. ${why}`,
  ]);
  const size = members.reduce((s, p) => s + p.cells, 0);
  ev(w, 'state', size > 520 ? 2 : size > 120 ? 1 : 0, line, l.cap);
  return b;
}
const free = (w: World, p: Polity, kind: BlocKind) =>
  !p.died && !p.over && p.cells >= INTRIGUE.least && !blocsOf(w, p.id).some(b => b.kind === kind);
/** The strongest among those who could be friends, and the rest that will sit at one table. */
function table(w: World, who: Polity[]): Polity[] {
  const by = [...who].sort((a, b) => b.mil - a.mil || a.id - b.id);
  const out: Polity[] = [];
  for (const p of by) {
    if (out.length < 5 && out.every(q => (p.relto.get(q.id)?.op ?? 0) > -0.12 && !foes(w, p.id, q.id))) {
      out.push(p);
    }
  }
  return out;
}
/** Why the leader fears it, from what is on record. */
function dread(w: World, l: Polity, foe: Polity): string {
  const g = l.relto.get(foe.id)?.past?.at(-1);
  if (g && w.year - g.y < 80) return `${P(l)} has not forgiven it. ${g.s}, in ${g.y}`;
  return foe.mil > l.mil * 1.4
    ? 'It has more soldiers than any one of them'
    : 'None of them would like to meet it alone';
}
function fear(w: World) {
  const strong = w.alive
    .map(i => w.pol[i])
    .filter(p => !p.over && p.cells >= 30)
    .sort((a, b) => b.mil - a.mil)
    .slice(0, 8);
  const T = wpick(w, strong, p => p.mil);
  if (!T || live(w).some(b => b.kind === 'against' && b.foe === T.id)) return;
  const afraid: Polity[] = [];
  for (const [q, r] of T.relto) {
    const o = w.pol[q];
    const back = o.relto.get(T.id);
    if (back && (r.border > 0.5 || back.gr > 0.2) && back.op < -0.08 && !back.ally && free(w, o, 'against')) {
      afraid.push(o);
    }
  }
  const t = table(w, afraid);
  if (t.length < 2 || t[0].mil > T.mil * 1.3) return;
  sign(w, 'against', t, dread(w, t[0], T), T.id);
}
/** Those a bloc is sworn against look for friends of their own. */
function answer(w: World) {
  const b = pick(
    w,
    live(w).filter(x => x.kind === 'against'),
  );
  if (!b) return;
  const T = w.pol[b.foe];
  if (!free(w, T, 'against')) return;
  const side = [...T.relto]
    .filter(([q, r]) => r.op > 0.05 && !b.members.includes(q) && free(w, w.pol[q], 'against'))
    .map(([q]) => w.pol[q])
    .filter(o => (o.relto.get(b.lead)?.op ?? 0) < 0.05);
  const t = table(w, side).slice(0, 3);
  if (t.length) sign(w, 'against', [T, ...t], `It is the answer to the ${b.name}`, b.lead);
}
function roads(w: World) {
  const r = wpick(w, w.routes, q => q.v);
  if (!r) return;
  const a = w.pol[w.own[w.cities[r.a].cell]];
  const c = w.pol[w.own[w.cities[r.b].cell]];
  if (!a || !c || a === c || !has(a.k0, a.k1, TK.coinage) || !has(c.k0, c.k1, TK.coinage)) return;
  if ((a.relto.get(c.id)?.op ?? 0) < 0.08 || foes(w, a.id, c.id)) return;
  const old = blocsOf(w, a.id)
    .concat(blocsOf(w, c.id))
    .find(b => b.kind === 'trade');
  if (!old) {
    if (free(w, a, 'trade') && free(w, c, 'trade')) {
      const t = `${V(w.cities[r.a])} and ${V(w.cities[r.b])} already trade every ${r.sea ? 'summer by sea' : 'season by road'}`;
      sign(w, 'trade', [a, c], t);
    }
    return;
  }
  const n = old.members.includes(a.id) ? c : a;
  if (old.members.length < 7 && !old.members.includes(n.id) && free(w, n, 'trade')) enter(w, old, n);
}
function banner(w: World) {
  const p = w.pol[pick(w, w.alive)];
  const R = w.religions[p.rel];
  if (R.folk || !free(w, p, 'faith')) return;
  const mates: Polity[] = [p];
  let threat = 0;
  for (const [q, r] of p.relto) {
    const o = w.pol[q];
    if (o.rel === p.rel && r.op > 0 && free(w, o, 'faith')) mates.push(o);
    else if (o.rel !== p.rel && !w.religions[o.rel].folk && r.border > 0.5 && r.op < -0.2) threat = q;
  }
  if (threat && mates.length > 1) {
    const t = table(w, mates);
    if (t.length > 1) {
      const o = w.pol[threat];
      sign(w, 'faith', t, `${P(o)} next door prays to ${w.religions[o.rel].god}`, 0, p.rel);
    }
  }
}

// Keeping -----------------------------------------------------------------------------------------------------------

function enter(w: World, b: Bloc, p: Polity) {
  b.members.push(p.id);
  b.roll.push({ p: p.id, from: w.year, to: 0, how: '' });
  note(b.past, [w.year, `${P(p)} joins`]);
  ev(w, 'state', 0, `${P(p)} joins the ${b.name}`, p.cap);
}
function leave(w: World, b: Bloc, id: number, how: string, told = 0) {
  b.members = b.members.filter(x => x !== id);
  const r = b.roll.find(x => x.p === id && !x.to);
  if (r) {
    r.to = w.year;
    r.how = how;
  }
  const p = w.pol[id];
  const s = `${P(p)} ${how}`;
  note(b.past, [w.year, p.died ? s : `${s} it`]);
  if (!p.died) ev(w, 'state', told, `${s} the ${b.name}`, p.cap);
}
function dissolve(w: World, b: Bloc, how: string) {
  b.to = w.year;
  b.end = how;
  for (const r of b.roll) if (!r.to) r.to = w.year;
  const yrs = w.year - b.from;
  const l = w.pol[b.lead];
  if (yrs > 15 && b.roll.length > 2) {
    ev(
      w,
      'state',
      loud(l, 1),
      fresh(w, [
        `The ${b.name} ends after ${yrs} years. ${how}`,
        `Nobody renews the ${b.name}. ${how}. It lasted ${yrs} years`,
      ]),
      l.cap,
    );
  }
}
function keep(w: World, b: Bloc) {
  for (const id of [...b.members]) {
    const p = w.pol[id];
    if (p.died) leave(w, b, id, 'is no more');
    else if (p.over && !b.members.includes(p.over)) {
      leave(w, b, id, `kneels to ${P(w.pol[p.over])} and leaves`);
    } else if (b.kind === 'faith' && p.rel !== b.rel) {
      leave(w, b, id, `takes another faith and leaves`, loud(p, 1));
    }
  }
  if (b.members.length < 2) return dissolve(w, b, 'There was no one left to swear it with');
  if (!b.members.includes(b.lead)) {
    b.lead = b.members.reduce((a, x) => (w.pol[x].mil > w.pol[a].mil ? x : a));
    note(b.past, [w.year, `${P(w.pol[b.lead])} takes the head of the table`]);
  }
  const l = w.pol[b.lead];
  if (b.kind === 'against') {
    const T = w.pol[b.foe];
    if (T.died) return dissolve(w, b, `${T.name} is gone, and with it the only thing they agreed on`);
    if (T.mil < l.mil * 0.45 && w.year - b.from > 9) {
      return dissolve(w, b, `${T.name} no longer frightens anyone`);
    }
  }
  for (const id of [...b.members]) {
    const p = w.pol[id];
    let sour = 0;
    for (const q of b.members) {
      if (q === id) continue;
      const r = relOf(p, q);
      r.op = clamp(r.op + 0.05, -1, 1);
      r.gr *= 0.9;
      if (r.op < -0.2) sour = q;
    }
    if (sour && id !== b.lead && chance(w, 0.3)) {
      leave(w, b, id, `will not sit with ${P(w.pol[sour])} and leaves`, loud(p, 1));
    } else if (b.kind === 'trade') p.trade *= 1 + 0.015 * (b.members.length - 1);
  }
}

// Being called ------------------------------------------------------------------------------------------------------

/** A war has just begun. Those who swore to come decide whether they meant it. */
function call(w: World, W: War) {
  const A = w.pol[W.a[0]];
  const D = w.pol[W.d[0]];
  if (A.died || D.died || W.cause === 'independence' || W.cause === 'succession') return;
  if (together(w, A.id, D.id)) {
    for (const b of blocsOf(w, A.id)) {
      if (!b.members.includes(D.id)) continue;
      leave(w, b, A.id, `turns on ${P(D)}, its own ally, and is struck from`, loud(A));
      for (const q of b.members) wrong(w, w.pol[q], A, `It broke the ${b.name} and turned on ${P(D)}`, 0.18);
    }
  }
  let came = 0;
  for (const b of blocsOf(w, D.id)) {
    const holds =
      (b.kind === 'against' && b.foe === A.id) ||
      (b.kind === 'faith' && A.rel !== b.rel && !b.members.includes(A.id));
    if (!holds) continue;
    for (const q of [...b.members]) {
      if (came >= INTRIGUE.called) break;
      const o = w.pol[q];
      if (q === D.id || W.a.includes(q) || W.d.includes(q) || o.over || o.wars > 1 || o.exhaust > 0.5) {
        continue;
      }
      if (foes(w, q, D.id)) continue;
      const near = (o.relto.get(A.id)?.border ?? 0) > 0.5;
      const r = relOf(D, q);
      if (chance(w, INTRIGUE.oath * (near ? 1.3 : 0.6) + 0.3 * r.op)) {
        W.d.push(q);
        o.wars++;
        came++;
        relOf(o, D.id).op = clamp(relOf(o, D.id).op + 0.08, -1, 1);
        r.op = clamp(r.op + 0.12, -1, 1);
        const s = `${P(o)} keeps its word and marches for ${P(D)}`;
        note(b.past, [w.year, s]);
        ev(w, 'war', loud(o, 1), `${s}, as the ${b.name} says it must`, o.cap);
      } else if (near) {
        wrong(w, D, o, `It had sworn the ${b.name}, and did not come when ${P(A)} did`, 0.1);
        note(b.past, [w.year, `${P(o)} is called to help ${P(D)}, and finds a reason not to`]);
      }
    }
  }
}
/** The great leagues of `politics.ts` are blocs too, and stay on the books until their work is done. */
function enrol(w: World, W: War) {
  const l = w.pol[W.a[0]];
  const members = W.a.map(i => w.pol[i]).filter(p => !p.died);
  if (members.length < 2) return;
  for (const p of members) {
    for (const b of blocsOf(w, p.id)) {
      if (b.kind === 'against') leave(w, b, p.id, 'joins a larger league and leaves');
    }
  }
  const b: Bloc = {
    id: number(w),
    name: `League of ${l.stem}`,
    kind: 'against',
    foe: W.d[0],
    rel: 0,
    members: members.map(p => p.id),
    roll: members.map(p => ({ p: p.id, from: w.year, to: 0, how: '' })),
    lead: l.id,
    from: w.year,
    to: 0,
    why: `${P(w.pol[W.d[0]])} had outgrown them all`,
    terms: [],
    end: '',
    past: [[w.year, `It goes to war at once, in the ${W.name}`]],
  };
  b.terms = TERMS.against(w, b);
  w.blocs!.push(b);
}

export function blocs(w: World) {
  remember(w);
  for (const id of w.active) {
    const W = w.wars[id];
    if (W.from !== w.year) continue;
    if (W.cause === 'league') enrol(w, W);
    else call(w, W);
  }
  for (const b of live(w)) if ((w.year + b.id) % 3 === 0) keep(w, b);
  if (w.alive.length < 5) return;
  const room = live(w).length < 3 + w.alive.length / 6;
  if (!room) return;
  if (chance(w, INTRIGUE.bloc)) fear(w);
  if (chance(w, INTRIGUE.bloc * 0.5)) answer(w);
  if (chance(w, INTRIGUE.bloc)) roads(w);
  if (chance(w, INTRIGUE.bloc * 0.6)) banner(w);
}
