// How gods at war hurt each other. Each blow lands on real people somewhere on the map, and has a price in power.
import { clamp } from './dmath';
import { chance, rint, wpick } from './rng';
import { F, P, V, addRel, fresh, scar } from './core';
import { disk, nearCity } from './land';
import { personName } from './language';
import { act, type PowerKey } from './powers';
import { standing } from './wonders';
import type { God, Pan, Temper } from './pantheon';
import type { City, World } from './types';

export type BlowKey = 'storm' | 'blight' | 'preacher' | 'champion' | 'burning';
export interface Blow {
  key: BlowKey;
  name: string;
  cost: number;
  /** How fond each kind of god is of it. */ love: Record<Temper, number>;
  /** The miracle it amounts to. Forbidding that one forbids this too. */ like?: PowerKey;
  /** Where it would land, or -1. */ find(w: World, pan: Pan, g: God, v: God): number;
  /** Does it, and returns what to say. Empty if it could not be done after all. */
  strike(w: World, pan: Pan, g: God, v: God, c: number): string;
}
/** A great god hits a wider country than a small one. */
const reach = (g: God) => 4 + 7 * Math.sqrt(g.share);
/** Living towns that pray to a god, the greatest first. */
const towns = (w: World, pan: Pan, v: God): City[] =>
  w.cities
    .filter(t => t && !t.dead && pan.of[w.rel[t.cell]] === v.id)
    .sort((a, b) => b.pop - a.pop || a.id - b.id);
const oneOf = (w: World, a: City[]) => wpick(w, a.slice(0, 8), t => Math.sqrt(t.pop + 1))?.cell ?? -1;

export const BLOWS: Blow[] = [
  {
    key: 'storm',
    name: 'Storm',
    cost: 4,
    love: { war: 3, harvest: 2, craft: 2, shadow: 2 },
    find: (w, pan, _g, v) => {
      const all = towns(w, pan, v);
      const ports = all.filter(t => w.m.coast[t.cell]);
      return oneOf(w, ports.length ? ports : all);
    },
    strike: (w, _pan, g, v, c) => {
      disk(w, c, reach(g), (j, f) => {
        w.boon[j] *= 1 - 0.45 * f;
        w.dev[j] *= 1 - 0.35 * f;
        w.pop[j] *= 1 - 0.05 * f;
        const t = w.city[j] ? w.cities[w.city[j]] : null;
        if (!t) return;
        t.pop *= 1 - 0.12 * f;
        scar(w, t, 0.25 * f, 'when the storm came');
      });
      const at = nearCity(w, c);
      return fresh(w, [
        `${g.name} throws a storm at ${at}, where they pray to ${v.name}. The roofs go first`,
        `Thunder walks into ${at} and stays nine days. ${g.name} wants ${v.name} to see it`,
        `The wind takes the fields and half the streets of ${at}. ${g.name} is laughing, the priests of ${v.name} say`,
      ]);
    },
  },
  {
    key: 'blight',
    name: 'Blight',
    cost: 4,
    love: { war: 1, harvest: 4, craft: 1, shadow: 3 },
    like: 'drought',
    find: (w, pan, _g, v) => {
      const lc = w.m.landCells;
      let best = -1;
      for (let k = 0; k < 60; k++) {
        const i = lc[rint(w, lc.length)];
        if (pan.of[w.rel[i]] === v.id && (best < 0 || w.pop[i] > w.pop[best])) best = i;
      }
      return best;
    },
    strike: (w, _pan, g, v, c) => {
      disk(w, c, reach(g), (j, f) => {
        w.boon[j] *= 1 - 0.7 * f;
        // The ground is hurt but never killed outright. That would outlast every god.
        if (w.soil && w.soil[j] < 1.6) w.soil[j] = Math.min(1.6, w.soil[j] + 0.5 * f);
      });
      const at = nearCity(w, c);
      return fresh(w, [
        `${g.name} breathes on the fields around ${at}, and the grain turns black. It belonged to the people of ${v.name}`,
        `Nothing green is left near ${at}. ${g.name} has a long arm, and ${v.name} did not see it coming`,
      `The seed at ${at} comes up grey. ${v.name} had promised those people a good year, and ${g.name} had heard it`,
      `${g.name} walks once round the fields of ${at} at night. In the morning the birds go somewhere else. It was the bread of those who pray to ${v.name}`,
      `At ${at} they bring the harvest home in one basket. They ask ${v.name} why. The answer is ${g.name}`,
      `Milk turns and ears stay empty around ${at}. ${g.name} calls it a letter to ${v.name}`,
      ]);
    },
  },
  {
    key: 'preacher',
    name: 'Rival preacher',
    cost: 5,
    love: { war: 1.5, harvest: 3, craft: 5, shadow: 2 },
    like: 'convert',
    find: (w, pan, _g, v) => oneOf(w, towns(w, pan, v)),
    strike: (w, pan, g, v, c) => {
      const who = personName(w, w.langs, w.cultures[w.cul[c]].lang, chance(w, 0.5));
      disk(w, c, reach(g), (j, f) => {
        if (pan.of[w.rel[j]] === v.id) addRel(w, j, g.rel, 0.2 + 0.45 * f);
      });
      const at = nearCity(w, c);
      const faith = F(w.religions[g.rel]);
      return fresh(w, [
        `${who} stands on the temple steps of ${v.name} in ${at} and speaks for ${g.name}. The crowd grows all summer`,
        `In ${at} a stranger named ${who} asks what ${v.name} has done for anyone lately, and hands out ${faith}`,
        `${who} walks through ${at} telling everyone what ${g.name} told them. ${faith} has a new street by winter`,
      ]);
    },
  },
  {
    key: 'champion',
    name: 'Champion',
    cost: 8,
    love: { war: 6, harvest: 1, craft: 2, shadow: 1.5 },
    like: 'hatred',
    find: (w, pan, g, v) => {
      const p = pairOf(w, pan, g, v);
      return p ? p[0].cap : -1;
    },
    strike: (w, pan, g, v) => {
      const p = pairOf(w, pan, g, v);
      if (!p) return '';
      const [mine, prey] = p;
      if (act(w, { y: w.year, k: 'hatred', c: mine.cap, a: mine.id, b: prey.id })) return '';
      // It is not said out loud as a miracle, so the ruler is raised here and not through the power.
      const r = mine.ruler;
      Object.assign(r, { blessed: true, great: true, at: mine.cells, mad: false });
      r.mart = Math.max(r.mart, 0.9);
      r.amb = Math.max(r.amb, 0.9);
      mine.legit = Math.max(mine.legit, 0.9);
      return fresh(w, [
        `${g.name} chooses ${r.name} of ${P(mine)} as its champion. The first errand is ${P(prey)}, which prays to ${v.name}`,
        `${r.name} of ${P(mine)} wears the sign of ${g.name} and marches on ${P(prey)}. ${v.name} is the real address`,
      ]);
    },
  },
  {
    key: 'burning',
    name: 'Burnt temple',
    cost: 7,
    love: { war: 4, harvest: 0.7, craft: 1, shadow: 4 },
    find: (w, pan, _g, v) => {
      const holy = w.religions[v.rel]?.holy ?? -1;
      const all = towns(w, pan, v);
      return (all.find(t => temples(w, pan, v, t).length) ?? all.find(t => t.cell === holy))?.cell ?? -1;
    },
    strike: (w, pan, g, v, c) => {
      const t = w.cities[w.city[c]];
      if (!t) return '';
      const [old] = temples(w, pan, v, t);
      const share = old ? 0.12 : 0.2;
      t.pop *= 1 - share;
      w.dev[c] *= 0.7;
      scar(w, t, share, 'when the temple burned');
      const f = w.religions[v.rel];
      // Nothing keeps a faith awake like losing something.
      f.zeal = clamp(f.zeal + 0.08);
      if (!old) {
        return `Fire falls on ${V(t)}, the holy town of ${F(f)}. ${g.name} chose the feast day of ${v.name}`;
      }
      old.gone = w.year;
      old.fate = 'burnt in a war of the gods';
      return fresh(w, [
        `The ${old.name} burns for three days in ${V(t)}. ${g.name} sent the fire, and ${v.name} was not at home`,
        `${g.name} finds the ${old.name}, which ${v.name} was proud of. ${V(t)} smells of smoke for a year`,
      ]);
    },
  },
];
const temples = (w: World, pan: Pan, v: God, t: City) =>
  standing(t).filter(q => q.kind === 'temple' && pan.of[q.rel] === v.id);
/** A strong realm of one god that touches a realm of the other and is not fighting anyone. */
function pairOf(w: World, pan: Pan, g: God, v: God) {
  const ready = w.alive
    .map(i => w.pol[i])
    .filter(p => pan.of[p.rel] === g.id && !p.wars && !pan.sky!.spare.includes(p.id))
    .sort((a, b) => b.mil - a.mil || a.id - b.id);
  for (const p of ready) {
    for (const [q, r] of p.relto) {
      const x = w.pol[q];
      if (
        r.border > 1 &&
        !x.died &&
        pan.of[x.rel] === v.id &&
        x.mil < p.mil * 1.1 &&
        !pan.sky!.spare.includes(q)
      ) {
        return [p, x] as const;
      }
    }
  }
  return null;
}
