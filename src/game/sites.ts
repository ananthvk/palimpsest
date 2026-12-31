// Places on the map that are not towns: camps of those who still walk, forts, and towns that have grown into each other.
// Each kind is one entry in SITES. It says what stands where, and what there is to tell about it.
import { STAGES } from '../sim/bands';
import { CHOKE_NAME, FORT_NAME } from '../sim/forts';
import { gangs, sizeOf } from '../sim/outlaws';
import { livesOff } from './outlaws';
import { bodyOf, demigods, sideOf } from '../sim/divine/field';
import type { Cult, Was } from '../sim/divine/cult';
import { nearCity } from '../sim/land';
import { binders } from '../sim/souls/binders';
import { HAUNTS, haunting } from '../sim/souls/haunts';
import { Z, spirits } from '../sim/spirits';
import { GIFTS, SPIRITS, called, type SpiritKey } from '../sim/spirits/kinds';
import { P } from '../sim/core';
import { SPOILED, marksOf } from '../sim/accidents/marks';
import { bandsNow } from '../sim/classes';
import { travelling } from '../sim/journeys';
import { bridgeSites, canalSites } from './crossings';
import { companies } from '../sim/companies';
import { packOf } from '../sim/fiction';
import { upper } from '../sim/core';
import type { World } from '../sim/types';

export type SiteKind =
  | 'haunt'
  | 'spirit'
  | 'den'
  | 'half'
  | 'spoiled'
  | 'camp'
  | 'fort'
  | 'mega'
  | 'door'
  | 'trial'
  | 'ring'
  | 'tents'
  | 'company'
  | 'traveller'
  | 'strike'
  | 'bridge'
  | 'canal';
export interface Site {
  id: string;
  kind: SiteKind;
  /** Which picture, within its kind. */ look: number;
  name: string;
  cell: number;
  color: number;
  /** Other provinces it reaches to. For a canal, all of them in turn. */ to?: number[];
  /** How far around it something goes on, in provinces. */ wide?: number;
  lines: string[];
}
const LOOK = { camp: 0, fort: 1, castle: 2, star: 3, base: 4 };
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const LOOKS: Was[] = [
  'hero',
  'mortal',
  'beast',
  'grove',
  'plant',
  'machine',
  'outsider',
  'woe',
  'herd',
  'wolves',
  'bees',
  'locusts',
  'crows',
];
/** At home, or wherever its side is fighting. */
function whereIs(w: World, c: Cult): number {
  const p = sideOf(w, c);
  if (!p || w.divine?.field?.[p.id]?.cult !== c.id) return c.cell;
  for (let k = 0; k < w.clash.length; k += 3) {
    if (w.clash[k] === p.id || w.clash[k + 1] === p.id) return w.clash[k + 2];
  }
  return c.cell;
}
export const SITES: ((w: World) => Site[])[] = [
  canalSites,
  bridgeSites,
  w =>
    (w.bands ?? [])
      .filter(b => !b.gone)
      .map(b => ({
        id: `band${b.id}`,
        kind: 'camp' as const,
        look: b.stage,
        name: b.name,
        cell: b.cell,
        color: w.cultures[b.cul].color,
        lines: [
          `${STAGES[b.stage]} of the [[c${b.cul}|${w.cultures[b.cul].name}]], about ${Math.max(20, Math.round(b.n * 100) * 10)} people. ${b.lead} speaks for them`,
          b.walks
            ? `They have moved ${times(b.walks)} since year ${b.y}`
            : `They have been here since year ${b.y}`,
        ],
      })),
  w =>
    (w.forts ?? [])
      .filter(f => !f.gone)
      .map(f => ({
        id: `fort${f.id}`,
        kind: 'fort' as const,
        look: LOOK[f.kind],
        name: f.name,
        cell: f.cell,
        color: w.pol[f.own]?.color ?? 0x888888,
        to: f.wall
          ? w.forts!.filter(q => !q.gone && q.wall === f.wall && q.id > f.id).map(q => q.cell)
          : undefined,
        lines: [
          `${FORT_NAME[f.kind]} on ${CHOKE_NAME[f.at]}, built by ${P(w.pol[f.by])} in year ${f.y}`,
          f.own !== f.by ? `It is held by ${P(w.pol[f.own])} now` : 'It has never changed hands for long',
          f.held || f.fell
            ? `It has held ${times(f.held)} since it last fell, and has been taken ${f.fell ? times(f.fell) : 'never'}`.replace(
                'been taken never',
                'never been taken',
              )
            : 'Nobody has attacked it yet',
          ...(f.wall ? ['It is part of a long wall'] : []),
        ],
      })),
  w =>
    (w.megas ?? []).map(m => ({
      id: `mega${m.id}`,
      kind: 'mega' as const,
      look: 0,
      name: m.name,
      cell: w.cities[m.cities[0]].cell,
      color: 0xf4dc93,
      to: m.cities.slice(1).map(c => w.cities[c].cell),
      lines: [
        `${m.cities.length} cities that have grown into one since year ${m.y}: ${m.cities
          .slice(0, 5)
          .map(c => `[[t${c}|${w.cities[c].name}]]`)
          .join(', ')}`,
        `${(m.pop / 1000).toFixed(1)} million people live in it`,
      ],
    })),
  w =>
    (w.shelters ?? [])
      .filter(s => !s.open || w.year - s.open < 120)
      .map(s => ({
        id: `door${s.id}`,
        kind: 'door' as const,
        look: s.open ? 1 : 0,
        name: s.name,
        cell: s.cell,
        color: w.pol[s.by]?.color ?? 0x9aa39a,
        lines: [
          s.by
            ? `A shelter under the ground, dug by ${P(w.pol[s.by])} in year ${s.y}`
            : 'A shelter under the ground. Whoever dug it was gone before the first year',
          s.open
            ? `Its door opened in year ${s.open}, after ${s.open - s.shut!} years`
            : s.found
              ? `It was opened from outside in year ${s.found}. ${s.why}`
              : s.shut
                ? `The door has been shut for ${w.year - s.shut} years. Nobody up here knows whether anyone is still alive in it`
                : 'It is empty, swept and stocked with tins',
        ],
      })),
  w =>
    demigods(w).map(c => {
      const at = whereIs(w, c);
      return {
        id: `half${c.id}`,
        kind: 'half' as const,
        look: LOOKS.indexOf(c.was),
        name: c.name,
        cell: at,
        color: 0xf4dc93,
        lines: [
          `${c.name}, ${bodyOf(c.was)!.name}, half a god`,
          at === c.cell ? 'It is at home, and people bring it things' : 'It is out with an army',
        ],
      };
    }),
  w =>
    gangs(w)
      .filter(g => g.men > 0.8)
      .map(g => ({
        id: `den${g.id}`,
        kind: 'den' as const,
        look: g.lines[0] === 'sea' ? 1 : 0,
        name: g.name,
        cell: g.cell,
        color: 0x2b2f36,
        lines: [
          `[[o${g.id}|${g.name}]], a ${sizeOf(g)} of about ${Math.max(20, Math.round(g.men * 20) * 5)}, living off ${livesOff(g)}`,
          `${g.boss.name}, called ${g.alias}, runs it`,
        ],
      })),
  w =>
    spirits(w).map(s => ({
      id: `spirit${s.id}`,
      kind: 'spirit' as const,
      look: (Object.keys(SPIRITS) as SpiritKey[]).indexOf(s.kind),
      name: s.name,
      cell: s.cell,
      color: s.heart < -0.15 ? 0xb06a8c : 0x9fe0d0,
      lines: [
        `${Z(s)}, ${called(s.kind)}`,
        s.pact
          ? `It has a contract with ${P(w.pol[s.pact.pol])}: ${GIFTS[s.pact.gift].says}`
          : SPIRITS[s.kind].seen[s.id % SPIRITS[s.kind].seen.length],
      ],
    })),
  w => {
    const masters = binders(w);
    return [
      ...haunting(w).map(h => ({
        id: `haunt${h.id}`,
        kind: 'haunt' as const,
        look: 0,
        name: h.name || HAUNTS[h.kind].name,
        cell: h.cell,
        color: 0xe8eef2,
        lines: [
          `Near ${nearCity(w, h.cell)}, since ${h.y}. ${HAUNTS[h.kind].now}`,
          `What lets them go: ${HAUNTS[h.kind].rest}`,
        ],
      })),
      ...masters.map(b => ({
        id: `binder${b.id}`,
        kind: 'haunt' as const,
        look: 1,
        name: `The house of ${b.who.name}`,
        cell: b.cell,
        color: 0x6b4f7a,
        lines: [`${b.who.name} came in ${b.y}, ${b.why}`, 'The dead who worked for nobody work here now'],
      })),
    ];
  },
  w =>
    marksOf(w)
      .filter(k => !k.over && w.m.land[k.cell])
      .map(k => {
        const art = w.magic?.arts[k.art - 1];
        const how = SPOILED[k.act];
        return {
          id: `spoiled${k.id}`,
          kind: 'spoiled' as const,
          look: Object.keys(SPOILED).indexOf(k.act),
          name: `${k.town}: ${how.name}`,
          cell: k.cell,
          color: 0x9fd4e6,
          lines: [
            how.now,
            `It happened in year ${k.y}${art ? `, when [[g${art.id}|${art.name}]] got away from its masters at [[t${k.city}|${k.town}]]` : ''}`,
          ],
        };
      }),
  // A town that has stopped working.
  w =>
    bandsNow(w)
      .filter(c => c.band!.out)
      .map(c => ({
        id: `strike${c.id}`,
        kind: 'strike' as const,
        look: 0,
        name: upper(c.band!.name),
        cell: c.cell,
        color: 0xb8322f,
        lines: [
          `[[t${c.id}|${c.name}]] stands still since ${c.band!.out!.y}`,
          `They want ${c.band!.out!.ask}`,
        ],
      })),
  w =>
    travelling(w).map(j => ({
      id: `journey${j.id}`,
      kind: 'traveller' as const,
      look: j.back ? 1 : 0,
      name: j.who.name,
      cell: j.at,
      color: w.cultures[j.cul].color,
      lines: [
        `[[j${j.id}|${j.who.name}]] of [[t${j.home}|${w.cities[j.home].name}]] left in ${j.y} to see ${j.aim}`,
        ...(j.held ? ['Held here as a spy'] : j.back ? ['On the way home'] : []),
        ...j.notes.slice(-1).map(n => n.s),
      ],
    })),
  w =>
    companies(w)
      .filter(c => c.men > 0.5)
      .map(c => ({
        id: `company${c.id}`,
        kind: 'company' as const,
        look: 2,
        name: `The ${c.name}`,
        cell: c.cell,
        color: 0x6d2f3a,
        lines: [
          `${Math.max(100, Math.round(c.men * 10) * 100).toLocaleString('en')} soldiers for hire under ${c.captain.name}, since ${c.y}`,
          c.serves
            ? `Paid by ${P(w.pol[c.serves.pol])} to fight ${P(w.pol[c.serves.foe])}`
            : 'Nobody is paying them at the moment. Lock the barn',
        ],
      })),
  // Tents outside a town that has just taken people in. After some years they are a quarter, and part of the town.
  w =>
    (w.flight?.all ?? [])
      .filter(q => !q.end && w.year - q.y < 6 && q.n > 1.5)
      .map(q => ({
        id: `tents${q.id}`,
        kind: 'tents' as const,
        look: q.n > 8 ? 2 : 1,
        name: `Tents outside ${w.cities[q.to].name}`,
        cell: w.cities[q.to].cell,
        color: w.cultures[q.cul].color,
        lines: [
          `${(Math.round(q.n * 10) * 100).toLocaleString('en')} of the [[c${q.cul}|${w.cultures[q.cul].name}]], from [[t${q.from}|${w.cities[q.from].name}]]`,
          `They came in ${q.y}. They left ${q.why}`,
        ],
      })),
  w => {
    const trials = packOf(w.cfg)?.stream?.trials;
    if (!trials) return [];
    return (w.fiction?.stream?.running ?? []).map(r => {
      const t = trials[r.trial];
      return {
        id: `trial${r.n}`,
        kind: 'trial' as const,
        look: 0,
        name: `Scenario ${r.n}: ${t.name}`,
        cell: r.cell,
        color: 0x7fd8ff,
        wide: t.far,
        lines: [
          `${upper(t.asks)}. It began in ${r.from} and ends in ${r.until}`,
          `Whoever comes out of it has a story, and ${t.pays} coins`,
        ],
      };
    });
  },
  w => {
    const kept = (w.fiction?.shadow?.rings ?? []).filter(r => !r.gone && r.holder && !w.pol[r.holder].died);
    // One mark for each realm that keeps any, because they are all kept in the same town.
    return [...new Set(kept.map(r => r.holder))].map(id => {
      const here = kept.filter(r => r.holder === id);
      return {
        id: `ring${id}`,
        kind: 'ring' as const,
        look: here.some(r => r.kind === 'one') ? 1 : 0,
        name: here.map(r => r.name).join(', '),
        cell: w.pol[id].cap,
        color: 0xe8c14e,
        lines: [`Kept by ${P(w.pol[id])}`, ...here.map(r => `${r.name}. ${upper(r.gives)}`)],
      };
    });
  },
];
export const sitesOf = (w: World): Site[] => SITES.flatMap(f => f(w));
