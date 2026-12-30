// What a city's page says when the city is not on the ground.
import { V } from '../sim/core';
import { HEIGHTS, highOf, type High, type HighKind, type Reason } from '../sim/heights';
import type { City, World } from '../sim/types';

export interface HeightD {
  kind: HighKind;
  since: number;
  title: string;
  lines: string[];
  /** Name of the beast or tree that carries it. */ by?: string;
}

const TITLE: Record<HighKind, string> = {
  air: 'A city in the sky',
  under: 'A city under the ground',
  back: 'A city that walks',
  tree: 'A city in the trees',
  ice: 'A city inside the ice',
  sea: 'A city on the sea floor',
};
const WHY: Record<Reason, string> = {
  glory: 'for glory',
  craft: 'because its people have always dug',
  raids: 'to be out of reach of raiders',
  plague: 'to get away from a plague',
  monster: 'to hide from the thing in the hills',
  winter: 'to live through the long winter',
  herd: 'because the herd was their living and would not stay',
  cold: 'because it is warmer inside than out',
  crowd: 'because there was no room left',
};

function holdsBy(w: World, c: City, h: High): string {
  const mana = Math.round((w.m.mana?.[c.cell] ?? 0) * 100);
  switch (h.kind) {
    case 'air':
      return `It hangs on the mana of the land below, which runs at ${mana} in 100 here. Under ${Math.round(HEIGHTS.stay * 100)} it begins to sink`;
    case 'under':
      return `Its people have dug ${h.deep} ${h.deep === 1 ? 'level' : 'levels'} so far`;
    case 'back':
      return `It rides on a herd of ${h.by ?? 'beasts'} and goes where they graze`;
    case 'tree':
      return `Its streets hang between ${h.by ?? 'great'} trees`;
    case 'ice':
      return 'Its halls are cut into ice that has not melted in memory';
    case 'sea':
      return 'It stands on the sea floor by the shore, and its air is pumped down';
  }
}

export function cityHeight(w: World, id: number): HeightD | null {
  const c = w.cities[id];
  const h = c?.high;
  if (!h) return null;
  const lines: string[] = [];
  if (h.to) {
    const end = {
      fell: 'fell out of the sky',
      landed: 'was set down again',
      left: 'was left',
      melted: 'melted',
      flooded: 'was flooded',
      silent: 'went silent',
    }[h.end ?? 'left'];
    lines.push(`From year ${h.y} to ${h.to}. It ${end}`);
    return { kind: h.kind, since: h.y, title: `Once ${TITLE[h.kind].toLowerCase()}`, lines, by: h.by };
  }
  lines.push(`Since year ${h.y}, ${WHY[h.why]}`, holdsBy(w, c, h));
  if (h.need > 0.35) lines.push('It is in trouble, and could fail within a lifetime');
  if (h.shut) lines.push(`Its doors have been shut since year ${h.shut}. Nobody outside knows who is left`);
  if (h.back) lines.push(`Its doors opened in year ${h.back[0]}, after ${h.back[1]} years without a word`);
  if (h.free) lines.push(`It cut its ropes in year ${h.free} and has ruled itself since`);
  const guard = HEIGHTS.guard[h.kind];
  if (guard > 1) {
    lines.push(
      `${V(c)} is ${guard >= 2 ? guard.toFixed(1).replace('.0', '') + ' times' : 'somewhat'} harder to take than a town on the ground`,
    );
  }
  return { kind: highOf(c)!.kind, since: h.y, title: TITLE[h.kind], lines, by: h.by };
}
