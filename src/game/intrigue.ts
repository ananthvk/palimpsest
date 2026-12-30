// What the panels show of courts, pacts, spies and heads of faiths. It is all read off the world as it stands.
import { P, V } from '../sim/core';
import { claims, courtOf, partyName, wishText } from '../sim/court';
import { blocsOf, live, type Bloc } from '../sim/blocs';
import { means } from '../sim/spies';
import { headName, seeOf } from '../sim/clergy';
import { manner, type Person } from '../sim/nobles';
import { foes } from '../sim/realm';
import { eraOf } from '../sim/tech';
import type { Polity, World } from '../sim/types';

const PLOTS = {
  murder: 'Planning a murder',
  coup: 'Planning to take power',
  revolt: 'Raising men in secret',
};
export interface FaceD {
  name: string;
  fem: boolean;
  age: number;
  people: number;
  manner: string;
  war: number;
  charm: number;
}
const face = (w: World, p: Person): FaceD => ({
  name: p.name,
  fem: p.fem,
  age: w.year - p.born,
  people: p.cul,
  manner: manner(p),
  war: p.mart,
  charm: p.wile,
});
const townOf = (w: World, i: number) => {
  const t = w.cities[w.city[i]];
  return t ? V(t) : '';
};

export type CourtD = NonNullable<ReturnType<typeof court>>;
export function court(w: World, id: number) {
  const p = w.pol[id];
  const c = courtOf(w, id);
  if (!p || p.died || !c) return null;
  const nameOf = (k: number) => {
    const f = c.parties.find(q => q.id === k);
    return f ? partyName(f) : 'someone';
  };
  return {
    color: p.color,
    era: eraOf(p.k0, p.k1),
    crown: c.crown,
    ruler: p.ruler.name,
    parties: c.parties.map(f => ({
      id: f.id,
      kind: f.kind,
      name: f.name,
      head: face(w, f.head),
      seat: townOf(w, f.at),
      since: f.since,
      how: f.how,
      power: f.power,
      mood: f.mood,
      wish: wishText(w, f, p),
      kin: f.kin ?? 0,
      bought: (f.bought ?? 0) > w.year,
      office: c.office === f.id,
      sore: f.sore && w.year - f.sore.y < 60 ? f.sore : null,
      plot: f.plot ? { s: PLOTS[f.plot.k], y: f.plot.y } : null,
      past: f.past.slice(-4).reverse(),
    })),
    feuds: c.feuds.map(q => ({ a: nameOf(q.a), b: nameOf(q.b), y: q.y, why: q.why, dead: q.dead })),
    claims: claims(w, p),
    votes: p.gov === 'republic' || p.gov === 'nation' || p.gov === 'union' ? p.elect : 0,
    log: [...c.log].reverse(),
  };
}

const pact = (w: World, b: Bloc) => ({
  id: b.id,
  name: b.name,
  kind: b.kind,
  foe: b.foe ? P(w.pol[b.foe]) : '',
  lead: b.lead,
  members: b.members,
  names: b.members.map(i => P(w.pol[i])),
  from: b.from,
  to: b.to,
  why: b.why,
  terms: b.terms,
  end: b.end,
  past: b.past.slice(-6).reverse(),
});
export type PactD = ReturnType<typeof pact>;

const warName = (w: World, a: number, b: number) =>
  w.active
    .map(i => w.wars[i])
    .find(W => (W.a.includes(a) && W.d.includes(b)) || (W.a.includes(b) && W.d.includes(a)))?.name ?? '';
export type FriendsD = NonNullable<ReturnType<typeof friends>>;
export function friends(w: World, id: number) {
  const p = w.pol[id];
  if (!p) return null;
  const S = w.spies;
  const ring = (r: NonNullable<typeof S>['rings'][number], other: number) => ({
    id: r.id,
    name: r.name,
    cover: r.cover,
    other: P(w.pol[other]),
    from: r.from,
    skill: r.skill,
    jobs: r.jobs,
    turned: r.turned ?? 0,
  });
  return {
    died: p.died,
    pacts: blocsOf(w, id).map(b => pact(w, b)),
    against: live(w)
      .filter(b => b.foe === id)
      .map(b => pact(w, b)),
    before: (w.blocs ?? [])
      .filter(b => !b.members.includes(id) && b.roll.some(r => r.p === id))
      .concat((w.blocs ?? []).filter(b => b.to && b.members.includes(id)))
      .map(b => {
        const r = b.roll.filter(q => q.p === id).at(-1)!;
        return { name: b.name, from: r.from, to: r.to, how: r.how || b.end };
      })
      .sort((a, b) => b.to - a.to)
      .slice(0, 8),
    ties: [...p.relto]
      .filter(([q]) => !w.pol[q].died)
      .map(([q, r]) => ({
        id: q,
        name: P(w.pol[q]),
        op: r.op,
        ally: r.ally,
        kin: r.tie,
        truce: r.truce > w.year ? r.truce : 0,
        war: foes(w, id, q) ? warName(w, id, q) : '',
        griefs: [...(r.past ?? [])]
          .reverse()
          .map(g => ({ y: g.y, s: g.s, truly: g.truly ? P(w.pol[g.truly]) : '' })),
      }))
      .filter(x => x.war || x.ally || x.kin || x.griefs.length || x.op < -0.3 || x.op > 0.25)
      .sort((a, b) => a.op - b.op),
    means: means(p)?.[2] ?? '',
    abroad: (S?.rings ?? []).filter(r => r.by === id).map(r => ring(r, r.on)),
    here: (S?.rings ?? []).filter(r => r.on === id).map(r => ring(r, r.by)),
    cells: (S?.cells ?? [])
      .filter(c => c.held === id || c.by === id)
      .map(c => ({ name: c.name, by: P(w.pol[c.by]), held: P(w.pol[c.held]), y: c.y, ours: c.by === id })),
    log: (S?.log ?? [])
      .filter(x => x.by === id || x.on === id)
      .slice(-10)
      .reverse(),
  };
}

export type TempleD = NonNullable<ReturnType<typeof temple>>;
export function temple(w: World, id: number) {
  const p = w.pol[id];
  const c = courtOf(w, id);
  if (!p || p.died || !c || c.temple.share === undefined) return null;
  const t = c.temple;
  const r = w.religions[p.rel];
  const s = seeOf(w, p.rel);
  return {
    faith: { id: r.id, name: r.name, folk: r.folk },
    head: s ? { name: headName(s), gloss: s.gloss, seat: townOf(w, s.at), here: w.own[s.at] === id } : null,
    anti: s?.anti?.by === id ? `${s.title} ${s.anti.name}` : '',
    share: t.share ?? 0,
    land: t.land,
    throne: t.throne ?? 0,
    altar: t.altar ?? 0,
    grip: t.grip,
    mode: t.mode,
    since: t.since ?? 0,
    blessed: t.crowned === p.ruler.from,
    ruler: p.ruler.name,
    cursed: t.cursed ?? null,
    hurt: t.hurt && w.year - t.hurt.y < 80 ? t.hurt : null,
  };
}
export type SeeD = NonNullable<ReturnType<typeof see>>;
export function see(w: World, rel: number) {
  const s = seeOf(w, rel);
  if (!s) return null;
  const realms = w.alive
    .map(i => w.pol[i])
    .filter(p => p.rel === rel && courtOf(w, p.id)?.temple.share !== undefined)
    .sort((a, b) => b.pop - a.pop)
    .slice(0, 8);
  return {
    title: s.title,
    gloss: s.gloss,
    name: headName(s),
    head: face(w, s.head),
    color: w.religions[rel].color,
    from: s.from,
    how: s.how,
    seat: townOf(w, s.at),
    born: s.born,
    captive: s.captive ? { by: P(w.pol[s.captive.by]), from: s.captive.from } : null,
    anti: s.anti
      ? {
          name: `${s.title} ${s.anti.name}`,
          by: P(w.pol[s.anti.by]),
          from: s.anti.from,
          at: townOf(w, s.anti.at),
        }
      : null,
    past: [...s.past].reverse(),
    log: [...s.log].reverse(),
    realms: realms.map(p => {
      const t = courtOf(w, p.id)!.temple;
      return { id: p.id, name: P(p), grip: t.grip, mode: t.mode, cursed: !!t.cursed };
    }),
  };
}

/** Everyone who matters and how they stand to each other, for the diagram. */
export type WebD = NonNullable<ReturnType<typeof web>>;
export function web(w: World, most: number) {
  const size = (p: Polity) => p.mil * (1 + 0.4 * blocsOf(w, p.id).length);
  const top = w.alive
    .map(i => w.pol[i])
    .sort((a, b) => size(b) - size(a))
    .slice(0, most || 24);
  const at = new Set(top.map(p => p.id));
  const ties: {
    a: number;
    b: number;
    op: number;
    ally: boolean;
    kin: boolean;
    war: string;
    grief: string;
  }[] = [];
  for (const p of top) {
    for (const [q, r] of p.relto) {
      if (q < p.id || !at.has(q)) continue;
      const back = w.pol[q].relto.get(p.id);
      const op = (r.op + (back?.op ?? r.op)) / 2;
      const war = foes(w, p.id, q) ? warName(w, p.id, q) : '';
      if (!war && !r.ally && !r.tie && op > -0.25 && op < 0.2) continue;
      const g = [...(r.past ?? []), ...(back?.past ?? [])].sort((x, y) => y.y - x.y)[0];
      ties.push({ a: p.id, b: q, op, ally: r.ally, kin: r.tie, war, grief: g ? `${g.s}, in ${g.y}` : '' });
    }
  }
  return {
    year: w.year,
    nodes: top.map(p => ({
      id: p.id,
      stem: p.stem,
      name: P(p),
      color: p.color,
      mil: p.mil,
      x: w.m.sx[p.cap],
      y: w.m.sy[p.cap],
      ruler: p.ruler.name,
    })),
    ties,
    pacts: live(w).map(b => pact(w, b)),
    old: (w.blocs ?? [])
      .filter(b => b.to)
      .slice(-14)
      .reverse()
      .map(b => pact(w, b)),
  };
}
