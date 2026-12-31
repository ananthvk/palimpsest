// One line on what the open map shows at a place, read off the map's own layers. The line beside the pointer and the title of
// the page of a place both come from here, so that they never differ.
import { BIOMES } from '../../sim/kinds';
import { METRES } from '../../game/summits';
import { towards, weatherAt } from '../../game/climates';
import { RULERS } from '../../render/rulers';
import type { MapMode } from '../../render/paint';
import { E } from '../engine';
import { overlay } from '../overlays';
import { cap, millions } from '../text';

/** People, in thousands, as the layers hold them: 20 steps for each doubling. */
const peopleAt = (cell: number) => (2 ** (E.layers()!.pop[cell] / 20) - 1) / 4;
/** Below this, in thousands, a province counts as empty. */
const FEW = 0.05;
export const lived = (cell: number) => peopleAt(cell) > FEW;
/** What a map with a named key says of a place. */
const keyed = (cell: number) => {
  const map = overlay();
  return map?.list.find(q => q.id === map.of[cell])?.name;
};
const step = (x: number, steps: number[], words: string[]) => words[steps.filter(s => x >= s).length];
const nobody = 'Nobody lives here';
const noRuler = 'No one rules here';
const people = (cell: number) => (lived(cell) ? `About ${millions(peopleAt(cell))} people` : nobody);

/** Warmer or colder than this, against other water as far north, and the map paints it. */
const TEPID = 0.02;
function currentAt(cell: number): string {
  const airs = E.m!.airs;
  if (!airs) return 'Still water';
  const gift = airs.gift[cell];
  const way = towards(airs.cx[cell], airs.cy[cell]);
  const kind = gift > TEPID ? 'Warm water' : gift < -TEPID ? 'Cold water' : 'Water';
  return way ? `${kind} going ${way}` : `${kind}, hardly moving`;
}
/** The maps that have something to say of the sea as well. On the others a press there opens the page of that water. */
export const AT_SEA: readonly MapMode[] = ['winds', 'heights'];
/** The maps that say something of their own about a place. The others open the page of a realm, a people or a faith. */
export const HERE: Partial<Record<MapMode, (cell: number) => string>> = {
  land: c => BIOMES[E.m!.biome[c]],
  climate: c => weatherAt(E.m!, c).name,
  winds: c => {
    if (!E.m!.land[c]) return currentAt(c);
    const { wind } = weatherAt(E.m!, c);
    return wind ? `Wind from the ${wind}` : 'Still air';
  },
  heights: c => {
    const metres = (Math.round(Math.abs(E.m!.elev[c] * METRES) / 10) * 10).toLocaleString('en');
    return `${metres} metres ${E.m!.land[c] ? 'high' : 'deep'}`;
  },
  goods: c => keyed(c) ?? 'Nothing known in the ground',
  money: c => keyed(c) ?? (lived(c) ? 'No money in use' : nobody),
  rule: c => {
    const realm = E.pols.get(E.layers()!.own[c]);
    return realm ? `Who decides: ${RULERS[realm.who || 'none'].name.toLowerCase()}` : noRuler;
  },
  tongues: c => {
    const speakers = E.culs.get(E.layers()!.cul[c]);
    return lived(c) && speakers ? `The language of the ${speakers.name}` : nobody;
  },
  knowledge: c => (lived(c) ? `${E.layers()!.tech[c]} skills known` : nobody),
  people,
  night: people,
  unrest: c => {
    const anger = E.layers()!.unrest;
    if (!E.layers()!.own[c]) return noRuler;
    // The past keeps no record of tempers.
    if (!anger) return 'Forgotten tempers';
    return step(anger[c] / 170, [0.2, 0.45, 0.75], ['Content', 'Grumbling', 'Angry', 'Close to revolt']);
  },
  trade: c => {
    const busy = E.layers()!.traffic;
    if (!busy) return 'Forgotten trade';
    return cap(
      step(busy[c], [1, 12, 60], ['no trade', 'little trade', 'much trade', 'a great deal of trade']),
    );
  },
};
