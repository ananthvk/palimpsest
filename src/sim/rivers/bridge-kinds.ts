// Every way to cross a river without getting wet. What a bridge is made of follows from what grows and lies beside the
// river, how wide it is and what people know. One more kind is one more entry.
import { clamp } from '../dmath';
import { know } from '../core';
import { TK } from '../tech';
import type { World } from '../types';

export interface BridgeKind {
  name: string;
  /** Crafts that somebody there must have. */ needs: number[];
  /** The most water it can span, in the measure of the map: 12 is a ford, 60 a broad river, 300 the greatest. */ span: number;
  /** How well it stands up to a flood, 0 to 1. */ holds: number;
  /** Years until it falls by itself when nobody looks after it. */ lasts: number;
  /** What it costs a realm. Nothing means that the people of the place build it themselves. */ cost: number;
  /** How good it is to have. A better one replaces a worse one when there is enough to carry over it. */ worth: number;
  /** How well the place suits it, 0 to about 1. */ fits: (w: World, i: number) => number;
  /** An army has to fight for it. */ guards?: true;
  /** What there is to say about it. */ note: string;
}
const steep = (w: World, i: number) => clamp((w.m.rough[i] - 1.7) / 1.2);
const always = () => 1;

export const BRIDGES = {
  log: {
    name: 'Log bridge',
    needs: [],
    span: 24,
    holds: 0.1,
    lasts: 25,
    cost: 0,
    worth: 1,
    fits: (w, i) => clamp(w.m.trees[i] * 2),
    note: 'Two tree trunks and a good deal of trust',
  },
  rope: {
    name: 'Rope bridge',
    needs: [],
    span: 60,
    holds: 0.9,
    lasts: 15,
    cost: 0,
    worth: 1.2,
    fits: (w, i) => steep(w, i),
    note: 'It hangs far above the water and is made again every few years, one rope at a time',
  },
  roots: {
    name: 'Bridge of living roots',
    needs: [],
    span: 30,
    holds: 0.85,
    lasts: 400,
    cost: 0,
    worth: 1.6,
    fits: (w, i) =>
      clamp((w.m.temp[i] - 0.66) * 8) * clamp((w.m.moist[i] - 0.55) * 4) * clamp(w.m.trees[i] * 1.6),
    note: 'It was not built but grown. Whoever plants one crosses it as an old person',
  },
  boats: {
    name: 'Bridge of boats',
    needs: [TK.boats, TK.wheel],
    span: 260,
    holds: 0.15,
    lasts: 12,
    cost: 1,
    worth: 1.5,
    fits: (w, i) => 1 - 0.8 * steep(w, i),
    note: 'Boats side by side with planks across. When a ship wants to pass, the bridge is opened in the middle',
  },
  timber: {
    name: 'Timber bridge',
    needs: [TK.wheel, TK.iron],
    span: 80,
    holds: 0.35,
    lasts: 45,
    cost: 2,
    worth: 2,
    fits: (w, i) => 0.35 + clamp(w.m.trees[i] * 1.5),
    note: 'It stands on piles driven into the bed of the river, and burns well',
  },
  stone: {
    name: 'Stone bridge',
    needs: [TK.masonry, TK.roads],
    span: 120,
    holds: 0.72,
    lasts: 350,
    cost: 6,
    worth: 3,
    fits: always,
    note: 'Its arches are round, and wide enough for the water of most years',
  },
  gate: {
    name: 'Fortified bridge',
    needs: [TK.masonry, TK.castles],
    span: 130,
    holds: 0.7,
    lasts: 350,
    cost: 10,
    worth: 3.1,
    // Built where somebody else lives on the other side, or close to it.
    fits: (w, i) => (foreign(w, i) ? 1.2 : 0),
    guards: true,
    note: 'It has a tower at each end and a gate that is shut at night. Everybody pays to cross',
  },
  iron: {
    name: 'Iron bridge',
    needs: [TK.steam, TK.steel],
    span: 200,
    holds: 0.82,
    lasts: 120,
    cost: 9,
    worth: 4,
    fits: always,
    note: 'It sings when a train goes over it',
  },
  hung: {
    name: 'Suspension bridge',
    needs: [TK.railways, TK.science],
    span: 900,
    holds: 0.94,
    lasts: 150,
    cost: 16,
    worth: 4.6,
    fits: (w, i) => clamp((w.m.flux[i] - 40) / 60),
    note: 'The road hangs from two towers, and nothing stands in the water but their feet',
  },
  poured: {
    name: 'Concrete bridge',
    needs: [TK.electric, TK.steel],
    span: 700,
    holds: 0.93,
    lasts: 90,
    cost: 10,
    worth: 4.8,
    fits: always,
    note: 'Nobody has ever painted a picture of it, and everybody uses it',
  },
  spell: {
    name: 'Bridge held up by magic',
    needs: [TK.wards, TK.math],
    span: 900,
    holds: 0.97,
    lasts: 60,
    cost: 12,
    worth: 3.6,
    fits: (w, i) => (w.m.mana ? clamp(w.m.mana[i] * 2) : 0),
    note: 'There is nothing under it. People walk faster on it than they need to',
  },
} as const satisfies Record<string, BridgeKind>;
export type BridgeKey = keyof typeof BRIDGES;
export const bridgeKind = (k: BridgeKey): BridgeKind => BRIDGES[k];

/** Land of another realm lies next to this. */
function foreign(w: World, i: number): boolean {
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[i * 8 + d];
    if (j >= 0 && w.own[j] && w.own[i] && w.own[j] !== w.own[i]) return true;
  }
  return false;
}
/** Everything that could be built here, best first. */
export function possible(w: World, i: number): BridgeKey[] {
  const much = w.m.flux[i];
  return (Object.keys(BRIDGES) as BridgeKey[])
    .map((k): [BridgeKey, number] => {
      const b = bridgeKind(k);
      const can = much <= b.span && b.needs.every(t => know(w, i, t));
      return [k, can ? b.worth * b.fits(w, i) : 0];
    })
    .filter(([, v]) => v > 0.35)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
}
