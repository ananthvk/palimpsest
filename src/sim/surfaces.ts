// What there is to write on, in any world. The list is grown from the plants, beasts and stones of that world, so a
// people of the dunes of a red sun writes on what grows there. Each surface is a few physical numbers and a tool, and
// the shape of the letters follows from those numbers alone. See rulesOf.
import { PHRASE } from './words/phrases';
import { isStrange, hasMana } from './nature';
import { clamp } from './dmath';
import { hash01 } from './rng';
import { B, R } from './kinds';
import { TK } from './tech';
import type { Beast, Plant } from './life';
import type { Nature } from './nature';

export type SurfaceKind =
  | 'clay'
  | 'wood'
  | 'slips'
  | 'bark'
  | 'leaf'
  | 'stone'
  | 'reed'
  | 'hide'
  | 'bone'
  | 'cloth'
  | 'wax'
  | 'cord'
  | 'metal'
  | 'crystal'
  | 'air'
  | 'scent'
  | 'paper'
  | 'print'
  | 'screen';
export type Tool =
  | 'press'
  | 'blade'
  | 'stylus'
  | 'chisel'
  | 'pen'
  | 'brush'
  | 'quill'
  | 'knot'
  | 'type'
  | 'dots'
  | 'light'
  | 'trail';
export interface Surface {
  key: string;
  kind: SurfaceKind;
  /** As in "written on wet clay". */ name: string;
  /** As in "with the cut end of a reed". */ by: string;
  tool: Tool;
  /** How much it resists the tool. */ hard: number;
  /** How strongly it runs one way, along the line of writing. */ grain: number;
  /** How readily a stroke along the grain splits it. */ split: number;
  /** How far one can carry it and hand it on. */ light: number;
  /** How good it is to write on, all told. */ worth: number;
  /** Where it is found. Empty means wherever `needs` and `where` allow. */ biomes: number[];
  where?: 'river' | 'marble' | 'gems' | 'metal' | 'mana' | 'nose';
  needs?: number;
  color: number;
}
/** What a surface does to a letter. Everything the drawing needs, and nothing about any one people. */
export interface Rules {
  tool: Tool;
  /** 0 no curves at all, 1 nothing but curves. */ curve: number;
  /** What becomes of a level stroke, and what of an upright one. */ level: 'keep' | 'slant' | 'bend';
  upright: 'keep' | 'slant' | 'bend';
  /** How many directions a stroke may take. 0 means any. */ ways: number;
  /** The most strokes a sign can bear. */ most: number;
  weight: number;
  /** Difference between thick and thin strokes. */ contrast: number;
  /** Finished ends. */ serif: number;
  /** How far the tool runs on without being lifted. */ run: number;
  /** A dot would go through or be lost, so it becomes a small ring. */ ring: boolean;
}
/** The numbers of this system in one place, for whoever builds worlds. */
export const WRITING = {
  /** A better surface must be this much better before a people changes its ways. */ habit: 1.35,
  /** Years a people keeps to a surface at least. */ settle: 110,
  /** Pull of what the rulers write on, and of what the neighbours use. */ ruler: 1.5,
  trade: 1.2,
  /** Chance in a decade that a ready people makes paper. */ paper: 0.02,
};

const low = (s: string) => s.toLowerCase();
const HOT_WET: number[] = [B.Jungle, B.Marsh];
type Make = Omit<Surface, 'key' | 'color' | 'by' | 'name' | 'biomes'>;
const KINDS: Record<SurfaceKind, Make> = {
  clay: {
    kind: 'clay',
    tool: 'press',
    hard: 0.1,
    grain: 0,
    split: 0,
    light: 0.2,
    worth: 1.15,
    where: 'river',
  },
  wood: { kind: 'wood', tool: 'blade', hard: 0.6, grain: 1, split: 0.3, light: 0.4, worth: 0.75 },
  slips: { kind: 'slips', tool: 'brush', hard: 0.2, grain: 0.2, split: 0, light: 0.6, worth: 0.85 },
  bark: { kind: 'bark', tool: 'stylus', hard: 0.3, grain: 0.6, split: 0.4, light: 0.8, worth: 0.7 },
  leaf: { kind: 'leaf', tool: 'stylus', hard: 0.2, grain: 0.9, split: 1, light: 0.9, worth: 0.95 },
  stone: {
    kind: 'stone',
    tool: 'chisel',
    hard: 0.9,
    grain: 0,
    split: 0,
    light: 0,
    worth: 0.8,
    needs: TK.masonry,
  },
  reed: { kind: 'reed', tool: 'pen', hard: 0.05, grain: 0.3, split: 0.1, light: 1, worth: 1.2 },
  hide: {
    kind: 'hide',
    tool: 'quill',
    hard: 0.05,
    grain: 0,
    split: 0,
    light: 0.9,
    worth: 0.75,
    needs: TK.herding,
  },
  bone: { kind: 'bone', tool: 'blade', hard: 0.8, grain: 0.3, split: 0.5, light: 0.4, worth: 0.45 },
  cloth: {
    kind: 'cloth',
    tool: 'brush',
    hard: 0,
    grain: 0.1,
    split: 0,
    light: 1,
    worth: 0.85,
    needs: TK.pottery,
  },
  wax: {
    kind: 'wax',
    tool: 'stylus',
    hard: 0.1,
    grain: 0,
    split: 0,
    light: 0.8,
    worth: 0.95,
    needs: TK.coinage,
  },
  cord: { kind: 'cord', tool: 'knot', hard: 0, grain: 0, split: 0, light: 1, worth: 0.7, needs: TK.herding },
  metal: {
    kind: 'metal',
    tool: 'stylus',
    hard: 0.5,
    grain: 0,
    split: 0,
    light: 0.5,
    worth: 0.6,
    where: 'metal',
    needs: TK.bronze,
  },
  crystal: {
    kind: 'crystal',
    tool: 'light',
    hard: 0.7,
    grain: 0,
    split: 0,
    light: 0.6,
    worth: 1.3,
    where: 'gems',
    needs: TK.philosophy,
  },
  air: {
    kind: 'air',
    tool: 'light',
    hard: 0,
    grain: 0,
    split: 0,
    light: 0.3,
    worth: 1.2,
    where: 'mana',
    needs: TK.philosophy,
  },
  scent: { kind: 'scent', tool: 'trail', hard: 0, grain: 0, split: 0, light: 0.2, worth: 0.9, where: 'nose' },
  paper: { kind: 'paper', tool: 'pen', hard: 0, grain: 0, split: 0, light: 1, worth: 1.7 },
  print: {
    kind: 'print',
    tool: 'type',
    hard: 0,
    grain: 0,
    split: 0,
    light: 1,
    worth: 2.5,
    needs: TK.printing,
  },
  screen: {
    kind: 'screen',
    tool: 'dots',
    hard: 0,
    grain: 0,
    split: 0,
    light: 1,
    worth: 3.6,
    needs: TK.computers,
  },
};
const made = (
  k: SurfaceKind,
  id: number | '',
  name: string,
  by: string,
  biomes: number[],
  color: number,
): Surface => ({
  ...KINDS[k],
  key: `${k}${id === '' ? '' : `.${id}`}`,
  name,
  by,
  biomes,
  color,
});
function fromPlant(p: Plant, wild: boolean): Surface[] {
  const n = low(p.name);
  // A palm already called one does not need to be told twice.
  const leafy = p.form === 'palm' || p.form === 'cap' || p.form === 'fern' ? [p.form] : [];
  const o: Surface[] = [];
  // Leaves big enough to write on need heat and rain, except under other suns.
  const big = p.form === 'palm' || wild ? p.biomes : p.biomes.filter(b => HOT_WET.includes(b));
  if (leafy.length && p.height > 0.9 && p.form !== 'cap' && big.length) {
    o.push(made('leaf', p.id, `strips of ${n} leaf`, PHRASE.sharpPoint, big, p.leaf));
  }
  if (p.form === 'cap' && p.height > 0.9) {
    o.push(made('hide', p.id + 1000, `the dried skin of the ${n}`, PHRASE.splitPen, p.biomes, p.bark));
  }
  if (p.form === 'tree' || p.form === 'fir') {
    const wet = p.biomes.filter(b => HOT_WET.includes(b));
    if (wet.length) {
      o.push(made('leaf', p.id, `${n} leaves`, PHRASE.sharpPoint, wet, p.leaf));
    } else if (p.use === 'timber') o.push(made('wood', p.id, `staves of ${n}`, 'a knife', p.biomes, p.bark));
    else if (hash01(p.seed, 3) < 0.5) {
      o.push(made('bark', p.id, `${n} bark`, 'a bone point', p.biomes, p.bark));
    } else o.push(made('slips', p.id, `thin slips of ${n}`, 'a soft brush', p.biomes, p.bark));
  }
  if (p.form === 'grass' && !p.use && p.biomes.some(b => b === B.Marsh || b === B.Shallows)) {
    o.push(made('reed', p.id, `pressed ${n} stems`, PHRASE.splitPen, [B.Marsh], p.bark));
  }
  if (p.form === 'bush' && !p.use) {
    o.push(made('cloth', p.id, `${n} cloth`, 'a soft brush', p.biomes, 0xe9e2cf));
  }
  return o;
}
function fromBeast(b: Beast, wing: boolean): Surface[] {
  const n = low(b.name);
  if (b.died || b.monster || b.sea || b.folk !== undefined) return [];
  if (b.size < 0.05 && b.body.wings && b.tame > 0.5) {
    return [
      made(
        'wax',
        b.id,
        `boards spread with ${n === 'bee' ? 'beeswax' : `${n} wax`}`,
        'a pointed stick',
        b.biomes,
        0x6b4a2c,
      ),
    ];
  }
  const o: Surface[] = [];
  if (b.tame > 0.75 && b.body.shag > 0.3) {
    o.push(made('cord', b.id, `knotted cords of ${n} wool`, 'the fingers', b.biomes, b.body.c2));
  }
  if (b.tame > 0.55 && b.size > 0.8 && b.diet !== 'meat' && b.body.hide !== 'feathers') {
    o.push(
      b.body.hide === 'scales' || b.body.hide === 'plates'
        ? made('bone', b.id, `the ${b.body.hide} of the ${n}`, 'a knife', b.biomes, b.body.c2)
        : made(
            'hide',
            b.id,
            `scraped ${n} hide`,
            wing ? 'a cut feather' : PHRASE.splitPen,
            b.biomes,
            0xe6d6b4,
          ),
    );
    if (b.body.hide === 'fur' && b.size > 1.8) {
      o.push(made('bone', b.id, `${n} shoulder bones`, 'a knife', b.biomes, 0xe8dfc8));
    }
  }
  return o;
}
const cache = new WeakMap<Nature, Map<string, Surface>>();
/** Everything that can be written on in this world, by key. Always the same for the same world. */
export function surfaces(n: Nature): Map<string, Surface> {
  let o = cache.get(n);
  if (o) return o;
  const good = (r: R) => low(n.goods[r]);
  const gem = n.matter.find(q => q.role === R.Gems);
  const wing = n.beasts.some(b => !b.died && b.body.wings > 0 && b.body.hide === 'feathers');
  const a: Surface[] = [
    made('clay', '', 'wet clay', 'the cut end of a stick', [], 0xb98a5e),
    ...n.plants.flatMap(p => fromPlant(p, isStrange(n.kind))),
    ...n.beasts.flatMap(b => fromBeast(b, wing)),
    made(
      'stone',
      '',
      `slabs of ${isStrange(n.kind) ? good(R.Marble) : 'stone'}`,
      'a chisel',
      [B.Mountain, B.Mediterranean, B.Desert],
      n.matter.find(q => q.role === R.Marble)?.color ?? 0xcfcabd,
    ),
    made(
      'metal',
      '',
      `beaten sheets of ${good(R.Copper)}`,
      'a blunt point',
      [],
      n.matter.find(q => q.role === R.Copper)?.color ?? 0xb87345,
    ),
    made('paper', '', 'paper', 'a pen', [], 0xf4efe0),
    made('print', '', 'printed sheets', 'cast type', [], 0xf7f4ea),
    made(
      'screen',
      '',
      hasMana(n.kind) ? 'lit crystal panes' : 'lit screens',
      'points of light',
      [],
      0x14262d,
    ),
  ];
  if (n.mana && gem) {
    a.push(made('crystal', '', `the inside of a ${low(gem.name)}`, 'a held thought', [], gem.color));
  } else if (gem && gem.glow > 0) {
    a.push(made('crystal', '', `cut ${low(gem.name)}`, 'a beam of light', [], gem.color));
  }
  if (n.mana) a.push(made('air', '', 'the air itself, where the mana is thick', 'one finger', [], 0x4a3f7a));
  if (isStrange(n.kind)) a.push(made('scent', '', 'posts and doorways, in scent', 'the wrist', [], 0x8a7a5a));
  o = new Map(a.map(s => [s.key, s]));
  cache.set(n, o);
  return o;
}
/** Physics to pen strokes. A wedge in clay, a cut across the grain, a round stroke that will not split a leaf. */
export function rulesOf(s: Surface, was?: Tool): Rules {
  // Paper takes whatever the scribes already had in their hands.
  const tool = s.kind === 'paper' && (was === 'brush' || was === 'quill') ? was : s.tool;
  const cut = tool === 'blade';
  const curve =
    tool === 'press' || tool === 'knot' || tool === 'dots'
      ? 0
      : s.split >= 1
        ? 1
        : clamp(1 - s.hard * 0.6 - s.grain * 0.7 * (tool === 'brush' ? 0.2 : 1));
  const inky = tool === 'pen' || tool === 'quill' || tool === 'brush';
  return {
    tool,
    curve,
    // Along the grain a cut vanishes and a scratch splits the leaf from end to end.
    level: s.split >= 1 ? 'bend' : cut && s.grain > 0.5 ? 'slant' : 'keep',
    upright: s.split >= 1 ? 'bend' : 'keep',
    ways: tool === 'press' ? 4 : cut ? 8 : tool === 'dots' ? 4 : 0,
    most: tool === 'press' ? 6 : cut ? 3 : tool === 'chisel' ? 4 : inky ? 5 : 4,
    weight: {
      press: 0.07,
      blade: 0.05,
      stylus: 0.036,
      chisel: 0.05,
      pen: 0.045,
      brush: 0.066,
      quill: 0.045,
      knot: 0.05,
      type: 0.055,
      dots: 0.09,
      light: 0.03,
      trail: 0.06,
    }[tool],
    contrast: {
      press: 0,
      blade: 0.2,
      stylus: 0,
      chisel: 0.45,
      pen: 0.6,
      brush: 0.8,
      quill: 0.75,
      knot: 0,
      type: 0.35,
      dots: 0,
      light: 0,
      trail: 0,
    }[tool],
    serif: tool === 'chisel' ? 1 : tool === 'type' ? 0.8 : tool === 'quill' ? 0.4 : 0,
    run:
      tool === 'quill'
        ? 0.8
        : tool === 'brush'
          ? 0.55
          : tool === 'pen'
            ? 0.6
            : s.kind === 'wax'
              ? 0.5
              : s.split >= 1
                ? 0.7
                : 0,
    ring: s.split > 0.9 || tool === 'light',
  };
}
