// What the map and the pages tell about getting across the land: bridges, canals, months without a road, and rivers that
// lie higher than the fields beside them. All of it is read off the world as it is.
import { P, V } from '../sim/core';
import { nearCity } from '../sim/land';
import { bridgeKind, BRIDGES, type BridgeKey } from '../sim/rivers/bridge-kinds';
import { crossings, type Bridge } from '../sim/rivers/bridges';
import { frozen, shutBy, shutHere, type Shut } from '../sim/rivers/seasons';
import { bedOf, SILT } from '../sim/rivers/silt';
import { RIVER } from '../sim/rivers/water';
import { isOn } from '../sim/rules';
import type { World } from '../sim/types';
import { inYears } from '../sim/words/time';
import { an } from '../sim/rivers/told';
import type { Site } from './sites';

/** The picture of what is left when a bridge has fallen. */
export const STUMPS = Object.keys(BRIDGES).length;
/** Years that the feet of a fallen bridge can still be seen. */
const SEEN = 40;
/** Goods over a bridge that are worth a word. */
const BUSY = 4;
const FELL: Record<NonNullable<Bridge['how']> | 'better', string> = {
  flood: 'a flood took it',
  war: 'it was broken in a war',
  age: 'it fell down of old age',
  dry: 'the river went away',
  better: 'a better one took its place',
};
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
/** Those that stood here before, the last one first. */
function before(b: Bridge): string[] {
  // The last entry of a fallen bridge is that bridge itself.
  const older = (b.fell ? b.past.slice(0, -1) : [...b.past]).reverse();
  if (!older.length) return [];
  const [kind, from, to, how] = older[0];
  const floods = older.filter(q => q[3] === 'flood').length;
  return [
    `Before it there was ${an(bridgeKind(kind).name.toLowerCase())} from ${from} to ${to}, until ${FELL[how]}`,
    ...(floods > 1 ? [`Floods have taken ${floods} bridges at this place`] : []),
  ];
}
export function bridgeSites(w: World): Site[] {
  const all = Object.values(w.bridges ?? {}).filter(
    b => !b.fell || (w.year - b.fell < SEEN && b.how !== 'dry'),
  );
  if (!all.length) return [];
  const goods = crossings(w);
  return all.map(b => {
    const kind = bridgeKind(b.kind);
    const payer = b.by ? w.pol[b.by] : undefined;
    const load = goods.get(b.cell) ?? 0;
    const built = `Built in year ${b.y}${payer ? ` by ${P(payer)}` : ' by the people who live here'}`;
    return {
      id: `bridge${b.cell}`,
      kind: 'bridge' as const,
      look: b.fell ? STUMPS : (Object.keys(BRIDGES) as BridgeKey[]).indexOf(b.kind),
      name: `${kind.name} near ${plain(nearCity(w, b.cell)).replace(/^the /, '')}${b.fell ? ', fallen' : ''}`,
      cell: b.cell,
      color: payer?.color ?? 0xd9c49a,
      lines: b.fell
        ? [
            `${built}. In ${b.fell} ${FELL[b.how ?? 'age']}`,
            'What is left of it still stands in the water',
            ...before(b),
          ]
        : [
            built,
            kind.note,
            ...(load > BUSY ? ['Much of the trade between the two banks goes over it'] : []),
            ...(b.worn > 0.75 ? ['It creaks, and it has been creaking for a while'] : []),
            ...before(b),
          ],
    };
  });
}
export function canalSites(w: World): Site[] {
  return (w.canals ?? [])
    .filter(c => !c.gone)
    .map(c => {
      const far = c.cells.length - 1;
      const at = c.cells[far >> 1];
      return {
        id: `canal${c.cells[0]}.${c.cells[far]}`,
        kind: 'canal' as const,
        look: 0,
        name: `Canal near ${plain(nearCity(w, at)).replace(/^the /, '')}`,
        cell: at,
        color: w.pol[c.by]?.color ?? 0x888888,
        to: c.cells,
        lines: [
          `Dug by ${P(w.pol[c.by])} in year ${c.y}, ${far === 1 ? 'one province' : `${far} provinces`} long`,
          c.ships
            ? 'It joins one sea to another, so that ships need not go round'
            : 'It joins two waters, so that boats need not be unloaded',
          ...(w.year - c.used > 5 ? [`Nothing has floated on it for ${inYears(w.year - c.used)}`] : []),
        ],
      };
    });
}
const WHY: Record<Exclude<Shut, ''>, string> = {
  snow: 'because of the snow',
  mud: 'because the thaw turns it to mud',
  rain: 'because of the great rains',
};
/** Months, as somebody would say them who has waited at a gate. */
export const monthsOf = (n: number) => (n < 1.5 ? 'about a month' : `about ${Math.round(n)} months`);
/** When and why the road through a province is shut, or nothing where it is open all year. */
export function shutAt(w: World, cell: number): string {
  const months = shutHere(w, cell);
  const why = shutBy(w, cell);
  return months < 0.75 || !why ? '' : `${monthsOf(months)} of the year ${WHY[why]}`;
}
/** Everything worth knowing about the roads and the river of one place. */
export function waysAt(w: World, cell: number): string[] {
  if (cell < 0 || !w.m.land[cell]) return [];
  const out: string[] = [];
  const shut = shutAt(w, cell);
  if (shut) out.push(`Carts cannot pass here for ${shut}`);
  const port = w.ports?.[w.city[cell]];
  if (port) out.push(`${V(w.cities[w.city[cell]])} has been a river port since year ${port}`);
  if (w.m.flux[cell] < RIVER.ford) return out;
  const b = w.bridges?.[cell];
  if (b && !b.fell)
    {out.push(`The river has ${an(bridgeKind(b.kind).name.toLowerCase())} here since year ${b.y}`);}
  else if (b) out.push(`There is no bridge here since ${b.fell}, when ${FELL[b.how ?? 'age']}`);
  else if (isOn(w, 'bridges'))
    {out.push(
      w.m.flux[cell] < RIVER.broad
        ? 'There is no bridge. People wade'
        : 'There is no bridge. People cross by boat',
    );}
  const ice = frozen(w, cell);
  if (ice > 1 && w.m.flux[cell] >= RIVER.boat)
    {out.push(`No boat gets through the ice for ${monthsOf(ice)} of the year`);}
  const bed = bedOf(w, cell);
  if (bed >= SILT.spoken) out.push('The river lies higher than the fields here, held up by its dikes');
  else if (bed >= SILT.breaks)
    {out.push('The river has filled much of its bed with mud, and the dikes grow with it');}
  return out;
}
