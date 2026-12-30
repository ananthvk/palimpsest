// How a people builds. Walls are made of what lies nearest, and the weather decides the roof: snow has to slide off, rain
// has to run off, and where neither falls a roof is one more room.
import { B, R } from '../../sim/kinds';
import { low, type Lived } from './land';

export interface Home {
  walls: 'stone' | 'timber' | 'mud' | 'hide' | 'reed' | 'brick' | 'glass' | 'dug' | 'snow';
  roof: 'steep' | 'pitched' | 'flat' | 'dome' | 'cone';
  wall: number;
  top: number;
  stilts: boolean;
  wide: number;
  floors: number;
  why: string[];
}
const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (q(16) << 16) | (q(8) << 8) | q(0);
};
export function homeOf(l: Lived): Home {
  const { warm, wet, era, folk } = l;
  const tree = l.plants.find(p => p.form === 'tree' || p.form === 'fir' || p.form === 'palm');
  const reed = l.plants.find(p => p.form === 'grass');
  const herd = l.beasts.find(b => !b.sea && b.tame > 0.65 && b.size > 0.8);
  const stone = l.w.m.nat?.matter.find(x => x.kind === 'stone');
  const rock = stone?.color ?? 0xb9b3a0;
  const why: string[] = [];
  const h: Home = {
    walls: 'mud',
    roof: 'pitched',
    wall: 0xcdb48a,
    top: 0xb89a5a,
    stilts: false,
    wide: 1,
    floors: 1,
    why,
  };
  const marsh = l.lands[B.Marsh] + l.lands[B.Jungle] * 0.7;
  const roams = !l.knows('farming') || (l.graze > 0.62 && l.trees < 0.15 && era < 4);
  if (folk?.digs && l.high + l.own(21) > 0.3) {
    Object.assign(h, { walls: 'dug', roof: 'dome', wall: mix(rock, 0x7a6a4a, 0.3), top: 0x7a9a5a });
    why.push('They dig. A house is a door in a hill, and the hill is the house');
  } else if (l.lands[B.Ice] + l.lands[B.Tundra] > 0.6 && !l.knows('masonry')) {
    Object.assign(h, { walls: 'snow', roof: 'dome', wall: 0xeaf2f4, top: 0xf6fafa });
    why.push('Snow is cut into blocks, because there is nothing else to cut');
  } else if (roams && herd) {
    Object.assign(h, {
      walls: 'hide',
      roof: wet > 0.4 ? 'cone' : 'dome',
      wall: mix(herd.body.c1, 0xe8dcc0, 0.6),
      top: mix(herd.body.c1, 0xd8c8a0, 0.45),
    });
    why.push(
      `Skins of the ${low(herd.name)} over poles. The whole house goes on its back when the grass is gone`,
    );
  } else if (era >= 7) {
    Object.assign(h, { walls: 'glass', roof: 'flat', wall: 0x9ab8c0, top: 0xd8d4c4, floors: 5 });
    why.push('Glass and poured stone. It could stand anywhere, and by now it does');
  } else if (era >= 5) {
    Object.assign(h, {
      walls: 'brick',
      roof: warm > 0.6 && wet < 0.4 ? 'flat' : 'pitched',
      wall: mix(0xa8563c, rock, 0.25),
      top: 0x5d6a70,
      floors: 3,
    });
    why.push('Brick, baked by the thousand, and a chimney for each floor');
  } else if ((l.high > 0.3 || l.goods.has(R.Marble) || l.trees < 0.25) && l.knows('masonry')) {
    Object.assign(h, { walls: 'stone', wall: rock, top: mix(rock, 0x8a4a34, 0.6), floors: 2 });
    why.push(
      l.trees < 0.25
        ? 'There is more stone here than wood, so walls are stone and beams are heirlooms'
        : 'The stone is good, and they know how to cut it',
    );
  } else if (l.trees > 0.38 && tree) {
    Object.assign(h, {
      walls: 'timber',
      wall: mix(tree.bark, 0xc09a68, 0.35),
      top: mix(tree.leaf, 0x7a6a48, 0.65),
      floors: l.knows('iron') ? 2 : 1,
    });
    why.push(`The ${low(tree.name)} gives beams, boards and shingles`);
  } else if (reed && (marsh > 0.4 || l.river > 0.5) && !l.knows('pottery')) {
    Object.assign(h, { walls: 'reed', roof: 'dome', wall: 0xc8b878, top: 0xb8a460 });
    why.push(`Bundles of ${low(reed.name)}, bent and tied. A house takes three days and lasts ten years`);
  } else why.push('Mud, pressed and dried. It is cheap, cool, and has to be done again after every rain');
  if (h.roof === 'pitched' || h.roof === 'steep') {
    if (warm < 0.4) {
      h.roof = 'steep';
      why.push('Roofs are steep, so that the snow slides off before it breaks them');
    } else if (wet < 0.34 && (h.walls === 'mud' || h.walls === 'stone')) {
      h.roof = 'flat';
      h.top = mix(h.wall, 0xffffff, 0.15);
      why.push('It hardly rains, so roofs are flat, and people sleep on them');
    } else if (wet > 0.62) {
      h.roof = 'steep';
      why.push('Roofs are steep and hang far over the walls, because of the rain');
    }
  }
  if (marsh > 0.45 && h.walls !== 'hide' && h.walls !== 'dug' && era < 6) {
    h.stilts = true;
    why.push('Floors stand on legs. The water comes up every year, and so do the snakes');
  }
  if (folk && folk.tall > 2.4) why.push('Doors are twice the height of those next door, and guests feel it');
  else if (folk && folk.tall < 0.9) why.push('A guest of any other kind has to eat in the garden');
  return h;
}
