import { NAME } from '../sim/words/names';
import type { Overlay } from '../game/shapes';
import type { StaticMap } from '../sim/terrain';
import type { Paint } from './gl';
import type { CulV, Layers, Live, PolV, RelV } from '../protocol';
import { RULERS } from './rulers';
export type MapMode =
  | 'live'
  | 'realms'
  | 'cultures'
  | 'tongues'
  | 'faiths'
  | 'knowledge'
  | 'people'
  | 'unrest'
  | 'trade'
  | 'land'
  | 'night'
  | 'rule'
  | 'money'
  | 'heights'
  | 'goods'
  | 'climate'
  | 'winds';
export const MODES: { key: MapMode; name: string; note: string }[] = [
  {
    key: 'live',
    name: 'World',
    note: 'Everything at once: realms, armies, carts, ships, herds and ruins. The other maps show one thing each.',
  },
  { key: 'realms', name: 'Realms', note: 'Who rules. Stripes are land held by an invading army.' },
  {
    key: 'cultures',
    name: 'Cultures',
    note: 'Who lives here. Stripes show a second people mixed in. Bare land has nobody in it.',
  },
  { key: 'tongues', name: 'Languages', note: 'Related languages share a hue.' },
  { key: 'faiths', name: 'Faiths', note: 'What people believe. Stripes show a second faith.' },
  { key: 'knowledge', name: 'Knowledge', note: 'Pale lands know little, dark lands know much.' },
  { key: 'people', name: 'People', note: 'How many live here.' },
  { key: 'unrest', name: 'Unrest', note: 'Red lands are close to revolt.' },
  {
    key: 'trade',
    name: 'Trade',
    note: 'Blue lines are sea lanes, brown ones are roads. The thicker the line, the more goes along it.',
  },
  { key: 'land', name: 'Land', note: 'The world with no borders. Pale patches are worn out soil.' },
  { key: 'night', name: 'Night', note: 'The world after dark, lit by the people in it.' },
  { key: 'rule', name: 'Rule', note: 'Who decides in each realm.' },
  { key: 'money', name: 'Money', note: 'What people pay with.' },
  {
    key: 'heights',
    name: 'Heights',
    note: 'Lines join land of the same height, in metres. Blue ones are depths.',
  },
  {
    key: 'goods',
    name: 'Riches',
    note: 'What the ground is known to hold. Seams run out, and later crafts find new ones.',
  },
  { key: 'climate', name: 'Climate', note: 'Warmth and rain through the year, in the classes of Köppen.' },
  {
    key: 'winds',
    name: 'Winds',
    note: 'White is wind. At sea, red water comes from warmer places and blue water from colder ones.',
  },
];
/** Maps that show the land itself. All the others are plain coloured sheets, so that one thing can be read at a glance. */
const GROUND: MapMode[] = ['live', 'land', 'night', 'heights', 'winds'];
export const isFlat = (mode: MapMode) => !GROUND.includes(mode);
/** A map layer that a system answers for on its own: a number for each place, and what each number means. */
type RGB = [number, number, number];
const ramp = (st: RGB[], t: number): RGB => {
  t = Math.max(0, Math.min(0.9999, t)) * (st.length - 1);
  const i = Math.floor(t);
  const f = t - i;
  const a = st[i];
  const b = st[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
};
const KNOW: RGB[] = [
  [240, 236, 214],
  [206, 217, 178],
  [139, 189, 159],
  [72, 145, 148],
  [38, 92, 122],
  [36, 48, 92],
];
const PEOPLE: RGB[] = [
  [240, 236, 218],
  [243, 206, 140],
  [226, 145, 90],
  [186, 74, 74],
  [104, 32, 68],
];
const ANGER: RGB[] = [
  [96, 152, 134],
  [206, 212, 170],
  [236, 190, 106],
  [206, 88, 62],
  [128, 26, 44],
];
/** The same colours as in the shader, for the key. */
const HEIGHT: RGB[] = [
  [168, 201, 158],
  [240, 230, 181],
  [230, 194, 138],
  [199, 153, 110],
  [178, 148, 130],
  [247, 247, 245],
];
const TRADE: RGB[] = [
  [238, 236, 220],
  [228, 208, 150],
  [214, 162, 66],
  [158, 98, 34],
];
export const LEGEND: Partial<Record<MapMode, { stops: RGB[]; lo: string; hi: string }>> = {
  knowledge: { stops: KNOW, lo: 'Stone tools', hi: NAME.starDrives },
  people: { stops: PEOPLE, lo: 'Empty', hi: 'Crowded' },
  unrest: { stops: ANGER, lo: 'Content', hi: 'In revolt' },
  trade: { stops: TRADE, lo: 'Quiet', hi: 'Busy' },
  heights: { stops: HEIGHT, lo: 'Shore', hi: 'Over 5,000 metres' },
};
export const hsl = (h: number, s: number, l: number): RGB => {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    t = ((t % 1) + 1) % 1;
    return (
      255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p)
    );
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
};
export const tongueColor = (c: CulV): RGB =>
  hsl((c.root * 0.61803 + 0.02) % 1, 0.34 + ((c.lang * 7) % 5) * 0.05, 0.42 + ((c.lang * 37) % 100) / 340);
export const css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Population as the layers store it, 20 for each doubling: some six hundred souls in a province the size of a small country, and five thousand. */
const EMPTY = 36;
const SETTLED = 90;
export function paintMap(
  m: StaticMap,
  mode: MapMode,
  l: Layers & Partial<Live>,
  pol: Map<number, PolV>,
  cul: Map<number, CulV>,
  rel: Map<number, RelV>,
  extra?: Overlay | null,
): Paint {
  const tints = new Map(extra?.list.map(x => [x.id, x.color]));
  const n = m.n;
  const id = new Uint16Array(n);
  const col = new Uint8Array(n * 4);
  const col2 = new Uint8Array(n * 4);
  const put = (a: Uint8Array, i: number, r: number, g: number, b: number, al: number) => {
    const k = i * 4;
    a[k] = r;
    a[k + 1] = g;
    a[k + 2] = b;
    a[k + 3] = al;
  };
  const hex = (a: Uint8Array, i: number, c: number, al: number) =>
    put(a, i, c >> 16, (c >> 8) & 255, c & 255, al);
  let fill = 0.92;
  let terr = 0.3;
  let glow = 1;
  /** How full the land looks: 0 where nobody lives, 1 where people are common. What nobody believes or speaks has no colour. */
  const lived = (i: number) => Math.max(0, Math.min(1, (l.pop[i] - EMPTY) / (SETTLED - EMPTY)));
  for (const i of m.landCells) {
    if (mode === 'night') {
      const o = l.own[i];
      const p = pol.get(o);
      id[i] = o;
      if (p) hex(col, i, p.color, 120);
    } else if (mode === 'realms' || mode === 'live') {
      const o = l.own[i];
      const p = pol.get(o);
      id[i] = o;
      if (p) {
        let c = p.color;
        if (l.occ && p.over && p.bond) {
          const q = pol.get(p.over);
          if (q) c = tint(q.color, p.color);
        }
        hex(col, i, c, 235);
      }
      const oc = l.occ?.[i];
      if (oc) {
        const q = pol.get(oc);
        if (q) hex(col2, i, q.color, 128);
      }
    } else if (mode === 'rule') {
      id[i] = l.own[i];
      hex(col, i, RULERS[pol.get(l.own[i])?.who || 'none']?.color ?? 0xd6d6cc, 235);
    } else if (extra) {
      id[i] = extra.of[i];
      hex(col, i, tints.get(id[i]) ?? 0xd6d6cc, id[i] ? 235 : 120);
    } else if (extra === null) {
      // Asked for, and not here yet.
      hex(col, i, 0xd6d6cc, 120);
    } else if (mode === 'cultures') {
      const c = l.cul[i];
      const v = lived(i) ? cul.get(c) : undefined;
      id[i] = v ? c : 0;
      if (!v) continue;
      hex(col, i, v.color, 215 * lived(i));
      const c2 = l.cul2?.[i];
      if (c2 && l.mix && l.mix[i] > 26) {
        const q = cul.get(c2);
        if (q) hex(col2, i, q.color, Math.min(255, l.mix[i] * 1.7));
      }
    } else if (mode === 'tongues') {
      const v = lived(i) ? cul.get(l.cul[i]) : undefined;
      id[i] = v ? v.lang + 1 : 0;
      if (v) {
        const t = tongueColor(v);
        put(col, i, t[0], t[1], t[2], 220 * lived(i));
      }
    } else if (mode === 'faiths') {
      const r = l.rel[i];
      const v = lived(i) ? rel.get(r) : undefined;
      id[i] = v ? r : 0;
      if (!v) continue;
      if (v.folk) hex(col, i, tint(v.color, 0xd6d8cc), 105 * lived(i));
      else hex(col, i, v.color, 225 * lived(i));
      const r2 = l.rel2?.[i];
      if (r2 && l.rmix && l.rmix[i] > 26) {
        const q = rel.get(r2);
        if (q && !(q.folk && !v.folk && l.rmix[i] < 60)) hex(col2, i, q.color, l.rmix[i]);
      }
    } else if (mode === 'heights' || mode === 'winds') {
      id[i] = 0;
    } else if (mode === 'land') {
      id[i] = 0;
      const t = l.soil?.[i] ?? 0;
      if (t > 250) hex(col, i, 0xecca84, 255);
      else if (t > 110) hex(col, i, 0xc9b283, 90);
    } else {
      id[i] = l.own[i];
      let c: RGB;
      if (mode === 'knowledge') c = ramp(KNOW, l.tech[i] / 48);
      else if (mode === 'people') c = ramp(PEOPLE, Math.max(0, l.pop[i] - 24) / 150);
      else if (mode === 'unrest') c = l.own[i] && l.unrest ? ramp(ANGER, l.unrest[i] / 170) : [214, 214, 204];
      else c = ramp(TRADE, Math.sqrt((l.traffic?.[i] ?? 0) / 150));
      put(col, i, c[0], c[1], c[2], 240);
    }
  }
  if (mode === 'night') {
    fill = 0.8;
    terr = 0.8;
    glow = 0.55;
  } else if (mode === 'live') {
    fill = 0.7;
    terr = 0.62;
  } else if (mode === 'heights') {
    terr = 1;
    glow = 0;
  } else if (mode === 'winds') {
    terr = 0.75;
    glow = 0;
  } else if (mode === 'climate') {
    fill = 0.88;
    terr = 0.35;
    glow = 0;
  } else if (mode === 'land') {
    fill = 0.7;
    terr = 0.85;
    glow = 0;
  } else if (mode === 'knowledge' || mode === 'people' || mode === 'unrest' || mode === 'trade') {
    glow = 0.42;
    terr = 0.15;
  }
  return {
    id,
    col,
    col2,
    fill: isFlat(mode) ? Math.max(fill, 0.95) : fill,
    terr,
    glow,
    night: mode === 'night',
    topo: mode === 'heights',
    flat: isFlat(mode),
  };
}
export const tint = (a: number, b: number) => {
  const f = (s: number) => Math.round(((a >> s) & 255) * 0.68 + ((b >> s) & 255) * 0.32);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
