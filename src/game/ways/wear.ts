// What a people wears. Cloth is made of whatever grows or grazes where they live, the cut follows from the heat, the wet
// and whether they ride, and the colour from the dyes they can get. A pattern is a people's own, and it needs a loom.
import { R } from '../../sim/kinds';
import type { Beast, Plant } from '../../sim/life';
import { hue } from '../../sim/life';
import { choose, low, type Lived } from './land';

export interface Outfit {
  top: {
    kind: 'bare' | 'chest' | 'over' | 'tunic' | 'robe' | 'coat' | 'suit';
    /** How far down it reaches, from the waist (0) to the ground (1). */ long: number;
    loose: number;
    /** 0 none, 1 to the hand. */ sleeve: number;
    color: number;
    fur?: number;
  };
  lower: { kind: 'none' | 'wrap' | 'skirt' | 'trousers'; long: number; loose: number; color: number };
  cloak?: { long: number; color: number };
  belt?: number;
  head: {
    kind: 'none' | 'band' | 'cap' | 'wide' | 'cloth' | 'fur' | 'feathers' | 'hood' | 'veil' | 'brim';
    color: number;
  };
  feet: { kind: 'bare' | 'sandals' | 'shoes' | 'boots'; color: number };
  trim: number;
  pattern: {
    kind: 'plain' | 'border' | 'bands' | 'stripes' | 'checks' | 'dots' | 'waves' | 'diamonds';
    color: number;
  };
  jewels: { n: number; color: number };
}
export interface Wear {
  man: Outfit;
  woman: Outfit;
  /** What it is made of, and the reasons, each a sentence. */ why: string[];
}
const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (q(16) << 16) | (q(8) << 8) | q(0);
};

/** Something that can be worn. `heat` is how warm it is, `fine` how well it takes a cut and a colour. */
interface Stuff {
  name: string;
  why: string;
  heat: number;
  fine: number;
  color: number;
  /** How easy it is to come by, against the rest. */ near: number;
}
const isWoolly = (b: Beast) => b.tame > 0.55 && b.body.shag > 0.25;
function stuffs(l: Lived): Stuff[] {
  const out: Stuff[] = [];
  const add = (s: Stuff) => out.push(s);
  for (const b of l.beasts.slice(0, 14)) {
    const n = low(b.name);
    if (b.sea) continue;
    const k = 0.35 + l.share(b.biomes);
    if (b.body.hide === 'fur' && b.size > 0.35 && isWoolly(b) && l.knows('herding')) {
      add({
        name: `${n} wool`,
        why: `They keep the ${n}, and it can spare its coat`,
        heat: 0.75,
        fine: 0.8,
        color: mix(b.body.c1, 0xe8dfc8, 0.6),
        near: 1.5 * k,
      });
    } else if (b.body.hide === 'fur' && b.size > 0.4 && b.tame < 0.7) {
      add({
        name: `${n} fur`,
        why: `The ${n} is hunted, and nothing of it is left behind`,
        heat: 1,
        fine: 0.35,
        color: b.body.c1,
        near: 0.7 * k,
      });
    } else if (b.body.hide === 'feathers') {
      add({
        name: `${n} feathers`,
        why: `Feathers of the ${n} are light, and every one is found and not taken`,
        heat: 0.35,
        fine: 0.25,
        color: b.body.c1,
        near: 0.3 * k,
      });
    } else if (b.body.hide === 'scales' && b.size > 0.8) {
      add({
        name: `${n} hide`,
        why: `The ${n} is tanned for its hide, by people who are careful`,
        heat: 0.4,
        fine: 0.45,
        color: b.body.c1,
        near: 0.35 * k,
      });
    }
    if (b.tame > 0.6 && b.size > 1 && l.knows('herding')) {
      add({
        name: `${n} leather`,
        why: `The ${n} pulls, feeds and in the end clothes them`,
        heat: 0.55,
        fine: 0.5,
        color: mix(b.body.c1, 0x8a5a34, 0.6),
        near: 0.8 * k,
      });
    }
  }
  for (const p of l.plants) {
    const n = low(p.name);
    const k = 0.35 + l.share(p.biomes);
    const cloth = (name: string, why: string, heat: number, fine: number, near: number) =>
      add({
        name,
        why,
        heat,
        fine,
        color: mix(p.form === 'grass' ? 0xd8c890 : 0xe8e0cc, p.leaf, 0.12),
        near: near * k,
      });
    if (p.form === 'bush' && !p.use) {
      cloth(`${n} cloth`, `The ${n} grows here with its own thread in it`, 0.3, 1, 1.3);
    } else if (p.form === 'grass') {
      cloth(`woven ${n}`, `The stalks of the ${n} are dried and plaited after the harvest`, 0.25, 0.4, 0.5);
    } else if ((p.form === 'tree' || p.form === 'palm') && l.warm > 0.6) {
      cloth(
        `beaten ${n} bark`,
        `The inner bark of the ${n} is soaked and beaten until it is soft`,
        0.25,
        0.5,
        0.75,
      );
    } else if (p.form === 'weed' && l.warm < 0.4) {
      cloth(`felted ${n}`, `The ${n} is all that grows, so they press it into felt`, 0.6, 0.3, 0.3);
    } else if (p.form === 'vine' && !p.use) {
      cloth(`knotted ${n}`, `Cord is made from the ${n}, and cloth from the cord`, 0.25, 0.45, 0.5);
    }
  }
  if (!out.length) {
    add({
      name: 'whatever the tide and the wind bring',
      why: 'Nothing that grows here can be worn for long',
      heat: 0.5,
      fine: 0.2,
      color: 0xb8a888,
      near: 1,
    });
  }
  return out;
}
/** Colours they can get, and where from. */
function dyes(l: Lived): { color: number; why: string; bright: number } {
  const plant = l.plants.find((p: Plant) => p.use === 'dye');
  if (l.knows('steam')) {
    return { color: l.c.color, bright: 0.85, why: 'Any colour can be bought in a tin now' };
  }
  if (l.goods.has(R.Dyes)) {
    return {
      color: l.c.color,
      bright: 0.75,
      why: 'Dye is found in their own country, and they are not shy with it',
    };
  }
  if (plant) {
    const c = plant.bloom || plant.leaf;
    return {
      color: mix(c, l.c.color, 0.35),
      bright: 0.6,
      why: `The colour comes out of the ${low(plant.name)}`,
    };
  }
  const ochre = hue(0.06 + l.own(3) * 0.06, 0.45, 0.45);
  return {
    color: ochre,
    bright: 0.4,
    why: 'The only colours are earth, ash and rust, and they make the most of them',
  };
}
const PATTERNS = ['border', 'bands', 'stripes', 'checks', 'dots', 'waves', 'diamonds'] as const;

function jewels(l: Lived): { n: number; color: number; what: string } {
  const found: [number, number, string][] = [
    [R.Gold, 0xe5b93c, 'gold'],
    [R.Gems, 0x4aa0a8, 'cut stones'],
    [R.Silver, 0xcfd6da, 'silver'],
    [R.Copper, 0xc07840, 'copper'],
  ];
  const f = found.find(x => l.goods.has(x[0]) && (x[0] === R.Gems || l.knows('bronze')));
  if (f) return { n: l.c.tr[3] > 0.6 ? 1 : 2, color: f[1], what: f[2] };
  if (l.coast > 0.25) return { n: 1, color: 0xf0e2cc, what: 'shells' };
  const horned = l.beasts.find(b => !b.sea && b.size > 0.8);
  return horned
    ? { n: 1, color: 0xeee6d2, what: `${low(horned.name)} teeth` }
    : { n: 1, color: 0xa8783c, what: 'seeds' };
}
export function wearOf(l: Lived): Wear {
  const { warm, wet, era } = l;
  const cold = Math.max(0, Math.min(1, (0.52 - warm) / 0.3));
  const hot = Math.max(0, Math.min(1, (warm - 0.58) / 0.2));
  const dry = wet < 0.36;
  const all = stuffs(l);
  const best = (want: number) => all.reduce((a, b) => (worth(b, want) > worth(a, want) ? b : a));
  const worth = (s: Stuff, want: number) =>
    s.near * (0.4 + s.fine) * (1.2 - Math.abs(s.heat - want)) * (0.9 + 0.2 * l.own(s.name.length));
  const main = best(0.25 + 0.65 * cold);
  const outer = cold > 0.35 ? best(1) : main;
  const dye = dyes(l);
  const woven = main.fine > 0.38 && l.knows('pottery');
  const base = woven ? mix(main.color, dye.color, dye.bright) : main.color;
  const pale = hot > 0.4 && dry ? mix(base, 0xf4ecd8, 0.62) : base;
  const second = mix(main.color, l.own(4) < 0.5 ? INK : dye.color, 0.35);
  const trim = l.goods.has(R.Gold) ? 0xe5b93c : mix(l.c.color, 0xf0e2c0, 0.45);
  const rides = l.knows('riding') && (l.graze > 0.4 || l.c.tr[0] > 0.6);
  const gem = jewels(l);
  const veiled =
    !!l.w.religions[l.w.rel[l.at]] &&
    !l.w.religions[l.w.rel[l.at]].folk &&
    l.w.religions[l.w.rel[l.at]].hier > 0.55 &&
    l.c.descent === 0 &&
    l.own(9) < 0.5;
  const shape =
    woven && l.knows('writing')
      ? choose(l, 5, [...PATTERNS])
      : woven
        ? choose(l, 5, ['border', 'bands', 'plain'] as const)
        : 'plain';
  const modern = era >= 6;
  const space = era >= 8;

  const outfit = (fem: boolean): Outfit => {
    const o: Outfit = {
      top: { kind: 'tunic', long: 0.3, loose: 0.4, sleeve: 0.5, color: pale },
      lower: { kind: 'none', long: 0.5, loose: 0.4, color: second },
      head: { kind: 'none', color: second },
      feet: { kind: 'shoes', color: 0x5a4030 },
      trim,
      pattern: { kind: shape, color: trim },
      jewels: { n: gem.n + (fem ? 1 : 0), color: gem.color },
    };
    if (space) {
      o.top = { kind: 'coat', long: 0.12, loose: 0.1, sleeve: 1, color: mix(base, 0xe8eef0, 0.55) };
      o.lower = { kind: 'trousers', long: 1, loose: 0.15, color: mix(second, 0xc8d4d8, 0.5) };
      o.feet.kind = 'boots';
      o.pattern = { kind: shape === 'plain' ? 'plain' : 'border', color: trim };
      return o;
    }
    if (modern) {
      // The old cut stays in the hem, the hat and the pattern.
      o.top = fem
        ? {
            kind: cold > 0.4 ? 'coat' : 'tunic',
            long: 0.5,
            loose: 0.45,
            sleeve: hot > 0.5 ? 0.35 : 0.9,
            color: base,
          }
        : {
            kind: hot > 0.6 ? 'tunic' : 'suit',
            long: 0.14,
            loose: 0.15,
            sleeve: hot > 0.6 ? 0.4 : 1,
            color: hot > 0.6 ? base : mix(base, 0x2b3e48, 0.6),
          };
      o.lower = fem
        ? { kind: 'skirt', long: 0.62, loose: 0.6, color: second }
        : { kind: 'trousers', long: 1, loose: 0.3, color: mix(second, 0x2b3e48, 0.5) };
      if (!fem) o.pattern = { kind: hot > 0.6 ? shape : 'plain', color: trim };
      o.head = {
        kind: hot > 0.5 && dry ? 'cloth' : cold > 0.6 ? 'fur' : fem ? 'none' : 'brim',
        color: second,
      };
      return o;
    }
    if (cold > 0.45) {
      o.top = {
        kind: 'coat',
        long: fem ? 0.75 : 0.5,
        loose: 0.55,
        sleeve: 1,
        color: mix(outer.color, base, 0.25),
        fur: mix(outer.color, 0xf5efe0, 0.55),
      };
      o.lower = { kind: 'trousers', long: 1, loose: 0.35, color: second };
      o.head = { kind: cold > 0.75 ? 'fur' : 'hood', color: outer.color };
      o.feet = { kind: 'boots', color: mix(outer.color, 0x4a3424, 0.5) };
      if (outer.fine < 0.5) o.pattern = { kind: shape === 'plain' ? 'plain' : 'border', color: trim };
    } else if (hot > 0.35 && !dry) {
      const chest = !fem ? (l.own(6) < 0.7 ? 'bare' : 'over') : l.own(7) < 0.6 ? 'chest' : 'over';
      o.top = { kind: chest, long: 0.1, loose: 0.2, sleeve: 0, color: pale };
      o.lower = { kind: 'wrap', long: fem ? 0.75 : 0.35 + l.own(8) * 0.3, loose: 0.3, color: base };
      o.feet.kind = 'bare';
      o.head = {
        kind: l.own(10) < 0.4 ? 'feathers' : l.own(10) < 0.75 ? 'band' : 'wide',
        color: l.own(10) < 0.4 ? dye.color : second,
      };
      o.jewels.n++;
    } else if (hot > 0.25 && dry) {
      o.top = { kind: 'robe', long: 0.94, loose: 0.85, sleeve: 0.95, color: pale };
      o.head = { kind: 'cloth', color: mix(pale, 0xffffff, 0.25) };
      o.feet.kind = 'sandals';
      if (shape !== 'plain') o.pattern.kind = 'border';
    } else {
      o.top = {
        kind: 'tunic',
        long: fem ? 0.3 : 0.4 + l.own(11) * 0.25,
        loose: 0.4,
        sleeve: fem ? 0.7 : 0.45,
        color: base,
      };
      o.lower =
        fem && !rides
          ? { kind: 'skirt', long: 0.92, loose: 0.7, color: second }
          : {
              kind: rides || cold > 0.15 ? 'trousers' : 'none',
              long: 1,
              loose: rides ? 0.8 : 0.2,
              color: second,
            };
      o.head = {
        kind: choose(
          l,
          fem ? 12 : 13,
          fem ? (['none', 'band', 'veil'] as const) : (['none', 'cap', 'band', 'wide'] as const),
        ),
        color: second,
      };
      o.feet.kind = rides ? 'boots' : warm > 0.52 ? 'sandals' : 'shoes';
      if (cold > 0.12 || l.own(14) < 0.4) o.cloak = { long: 0.8, color: mix(outer.color, dye.color, 0.4) };
    }
    if (veiled && fem) o.head.kind = 'veil';
    o.belt = o.top.kind === 'bare' ? trim : second === o.top.color ? trim : mix(second, INK, 0.3);
    return o;
  };
  const why = [`They wear ${main.name}. ${main.why}`];
  if (outer !== main) why.push(`Over it goes ${outer.name}, for the winters`);
  if (space) {
    why.push('Clothes are made to be sealed at the neck now, and only the pattern says where anyone is from');
  } else if (modern) why.push('The cut is the same as everywhere since the machines. The colours are not');
  else if (hot > 0.35 && !dry) why.push('It is hot and wet, and a wet shirt is worse than none');
  else if (hot > 0.25 && dry) why.push('The sun is the enemy, so everything is loose, pale and long');
  else if (rides) why.push('They ride, and so they wear trousers and boots');
  why.push(dye.why);
  if (woven && shape !== 'plain') {
    why.push(`${PATTERN_WORDS[shape]} mark their cloth, and strangers know them by it`);
  }
  why.push(`${gem.what[0].toUpperCase()}${gem.what.slice(1)} at the neck, for those who can show it`);
  return { man: outfit(false), woman: outfit(true), why };
}
const INK = 0x16313b;
const PATTERN_WORDS: Record<(typeof PATTERNS)[number], string> = {
  border: 'Lines along the hem',
  bands: 'Broad bands',
  stripes: 'Stripes',
  checks: 'Checks',
  dots: 'Dots',
  waves: 'Waves',
  diamonds: 'Diamonds',
};
/** Clothes of nowhere in particular, for a page about a whole kind. */
export function plainWear(k: number): Outfit {
  const color = [0x2b6f73, 0xa8324a, 0xd9a322, 0x5d6fa8][k % 4];
  return {
    top: { kind: 'tunic', long: 0.45, loose: 0.35, sleeve: 0.45, color },
    lower: { kind: k % 2 ? 'skirt' : 'trousers', long: 0.9, loose: 0.4, color: mix(color, INK, 0.5) },
    head: { kind: 'none', color },
    feet: { kind: 'shoes', color: 0x5a4030 },
    trim: 0xe2cf9a,
    belt: 0x5a4030,
    pattern: { kind: 'border', color: 0xe2cf9a },
    jewels: { n: 0, color: 0 },
  };
}
