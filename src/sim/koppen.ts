// What kind of climate a place has, by the letters that Wladimir Köppen gave to them: warmth and rain, month by month.
// The months are worked out from the year's mean, how far the sea is, and which belt of wind the place lies in.
import { column } from './around';
import { clamp } from './dmath';
import { along, planetOf } from './planet';
import { northAt, RAIN_FOR, WARM_FOR } from './earth';
import type { StaticMap } from './terrain';

export interface Months {
  /** Degrees: the year's mean, the warmest month and the coldest. */ mean: number;
  hot: number;
  cold: number;
  /** Rain in millimetres a year. */ rain: number;
  /** When it falls: 1 all in summer, -1 all in winter. */ summer: number;
}
export const CLIMATES: Record<string, { name: string; color: number; says: string }> = {
  Af: { name: 'Rainforest', color: 0x1f5f8b, says: 'Hot and wet in every month' },
  Am: { name: 'Monsoon', color: 0x2f86b7, says: 'Hot, with one great rainy season' },
  Aw: { name: 'Savanna', color: 0x6fb3d6, says: 'Hot, wet in one half of the year and dry in the other' },
  BWh: { name: 'Hot desert', color: 0xd9583b, says: 'Hot, and almost no rain' },
  BWk: { name: 'Cold desert', color: 0xe59483, says: 'Almost no rain, and cold winters' },
  BSh: { name: 'Hot steppe', color: 0xe8a33d, says: 'Hot, with rain for grass but not for trees' },
  BSk: { name: 'Cold steppe', color: 0xf0ca7a, says: 'Dry, with cold winters' },
  Csa: { name: 'Hot dry summers', color: 0xe6df4a, says: 'Rain in winter, long hot summers without any' },
  Csb: { name: 'Mild dry summers', color: 0xc3bd3a, says: 'Rain in winter, mild dry summers' },
  Cwa: { name: 'Wet summers', color: 0x8fd39a, says: 'Dry winters, hot wet summers' },
  Cwb: { name: 'Highland', color: 0x5fb87a, says: 'Dry mild winters, cool wet summers' },
  Cfa: { name: 'Warm and humid', color: 0xb9e06a, says: 'Hot summers, mild winters, rain in all of them' },
  Cfb: { name: 'Oceanic', color: 0x6ec84f, says: 'Never very hot, never very cold, and usually damp' },
  Cfc: { name: 'Cold oceanic', color: 0x3f9a4a, says: 'Cool and damp, with a short summer' },
  Dfa: { name: 'Hot summers, hard winters', color: 0x4fd0d6, says: 'Hot summers and snow in winter' },
  Dfb: { name: 'Warm summers, hard winters', color: 0x3aa9bd, says: 'Warm summers and long snow' },
  Dfc: { name: 'Subarctic', color: 0x2c7f8c, says: 'A short summer between long winters' },
  Dfd: { name: 'Bitter subarctic', color: 0x1e5560, says: 'Winters that freeze the breath' },
  Dwa: { name: 'Dry hard winters', color: 0x9aa6e0, says: 'Hot wet summers and dry freezing winters' },
  Dwb: {
    name: 'Dry hard winters, warm summers',
    color: 0x7b86cc,
    says: 'Warm wet summers, dry freezing winters',
  },
  Dwc: { name: 'Dry subarctic', color: 0x5a63ab, says: 'A short wet summer, then dry bitter cold' },
  Dsb: { name: 'Snow and dry summers', color: 0xb583bd, says: 'Snow in winter, little rain in summer' },
  Dsc: { name: 'Subarctic, dry summers', color: 0x8f5f9b, says: 'Long snow and short dry summers' },
  ET: { name: 'Tundra', color: 0xaeb6bb, says: 'Too cold for trees' },
  EF: { name: 'Ice', color: 0xe4e9ec, says: 'Never above freezing for long' },
};
const flip = (t: readonly (readonly [number, number])[]) => t.map(([a, b]) => [b, a] as const);
const DEGREES = flip(WARM_FOR);
const RATIO = flip(RAIN_FOR);

/** 1 where the land to the west is soon sea and stays sea, 0 on the far side of a continent. */
function openWest(m: StaticMap, i: number): number {
  const reach = Math.round(m.h / 7);
  let land = 0;
  const x = i % m.w;
  for (let k = 1; k <= reach; k++) {
    const west = column(m, x - k);
    if (west >= 0) land += m.land[i - x + west];
  }
  return clamp(1.25 - (land / reach) * 2.2);
}
/** The year at a place, from what the map keeps about it. */
export function monthsAt(m: StaticMap, i: number): Months {
  const planet = planetOf(m.cfg);
  const y = Math.floor(i / m.w);
  const lat =
    m.cfg.shape === 'earth' ? Math.abs(northAt((y + 0.5) / m.h)) / 90 : Math.abs(y / (m.h - 1) - 0.5) * 2;
  const inland = m.airs?.inland[i] ?? 0.3;
  const mean = along(DEGREES, m.temp[i]);
  const swing = (8 + 30 * inland) * lat * planet.seasons;
  const rain = along(RATIO, m.moist[i]) * Math.max(150, 20 * mean + 280);
  const belt = lat * planet.belts;
  // The dry belt moves with the sun. Near the equator that brings summer rain, and further out, on shores that face the
  // westerlies, it takes the summer rain away.
  const tropic = belt < 0.3 ? clamp((belt - 0.05) * 6) : 0;
  const dry =
    belt > 0.31 && belt < 0.52 ? clamp((0.52 - belt) * 14) * clamp(1.15 - inland * 3.2) * openWest(m, i) : 0;
  const summer = tropic ? tropic * 0.85 : dry ? -dry : clamp(inland * 0.95 - 0.1);
  return { mean, hot: mean + swing, cold: mean - swing, rain, summer };
}
/** The letters for a place. */
export function koppen(t: Months): string {
  if (t.hot < 10) return t.hot > 0 ? 'ET' : 'EF';
  const thirst = Math.max(60, 20 * t.mean + 140 + 140 * t.summer);
  if (t.rain < thirst) return `B${t.rain < thirst / 2 ? 'W' : 'S'}${t.mean >= 18 ? 'h' : 'k'}`;
  if (t.cold >= 18) {
    const driest = (t.rain / 12) * (1 - Math.abs(t.summer) * 1.05);
    return driest >= 60 ? 'Af' : driest >= 100 - t.rain / 25 ? 'Am' : 'Aw';
  }
  const first = t.cold > -3 ? 'C' : 'D';
  const second = t.summer < -0.4 ? 's' : t.summer > 0.65 ? 'w' : 'f';
  // Four months above ten degrees make a warm summer.
  const long = t.mean + (t.hot - t.mean) * 0.5 >= 10;
  const third = t.hot >= 22 ? 'a' : long ? 'b' : t.cold < -38 ? 'd' : 'c';
  const all = first + second + third;
  return CLIMATES[all] ? all : (NEAREST[all] ?? 'Cfb');
}
/** Kinds so rare that they share a colour with a neighbour. */
const NEAREST: Record<string, string> = {
  Csc: 'Csb',
  Cwc: 'Cwb',
  Dsa: 'Dsb',
  Dsd: 'Dfd',
  Dwd: 'Dwc',
};
