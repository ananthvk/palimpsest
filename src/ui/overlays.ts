// Map layers that the simulation is asked for only while someone looks at them. A new one is a line in ASKS, a line in
// MODES in render/paint.ts, and an answer in game/answers.ts that takes a year.
import type { Overlay } from '../game/shapes';
import type { MapMode } from '../render/paint';
import type { StaticMap } from '../sim/terrain';
import { climateMap } from '../game/climates';
import { E } from './engine';

const ASKS: Partial<Record<MapMode, string>> = { money: 'moneyMap', goods: 'goodsMap' };
/** Layers that come from the map alone, worked out once for each map. */
const DRAWN: Partial<Record<MapMode, (m: StaticMap) => Overlay>> = { climate: climateMap };
let drawn: { m: StaticMap; mode: MapMode; map: Overlay } | null = null;
let have: { key: string; mode: MapMode; map: Overlay | null } | null = null;
let asked = '';
/** The layer for this mode and year. While a newer one is on its way, the last one stays. */
export function overlay(): Overlay | null | undefined {
  const draw = DRAWN[E.mode];
  if (draw && E.m) {
    if (drawn?.m !== E.m || drawn.mode !== E.mode) drawn = { m: E.m, mode: E.mode, map: draw(E.m) };
    return drawn.map;
  }
  const kind = ASKS[E.mode];
  if (!kind) return undefined;
  const year = Math.round(E.year);
  const key = `${E.mapVer}|${kind}|${E.speed > 20 ? Math.floor(year / 5) : year}`;
  if (have?.key !== key && asked !== key) {
    asked = key;
    const mode = E.mode;
    void E.ask<Overlay>(kind, E.view === null ? 1e9 : year).then(map => {
      have = { key, mode, map };
      asked = '';
      E.bump();
    });
  }
  return have?.mode === E.mode && have.key.startsWith(`${E.mapVer}|`) ? have.map : null;
}
