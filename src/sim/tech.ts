import { NAME } from './words/names';
import { R } from './kinds';
// What people know lives on the land, cell by cell. It spreads by contact and can be lost.
export interface Tech {
  id: number;
  key: string;
  name: string;
  era: number;
  pre: string[];
  w: number;
  food?: number;
  mil?: number;
  reach?: number;
  sail?: number;
  trade?: number;
  def?: number;
  needs?: R;
  where?: 'coast' | 'river' | 'horse' | 'ore' | 'any';
  note: string;
  /** Not in this world. */ off?: boolean;
  /** Comes easier where mana is thick. */ mana?: boolean;
}
export const ERAS = [
  'Stone',
  'Bronze',
  'Iron',
  'Classical',
  'Medieval',
  'Renaissance',
  'Industrial',
  'Modern',
  'Atomic',
  'Orbital',
  'Stellar',
];
const T: Omit<Tech, 'id'>[] = [
  {
    key: 'farming',
    name: 'Farming',
    era: 0,
    pre: [],
    w: 1,
    food: 1.6,
    note: 'Grain can be stored, taxed and stolen.',
  },
  {
    key: 'pottery',
    name: 'Pottery',
    era: 0,
    pre: ['farming'],
    w: 2,
    food: 0.25,
    trade: 0.1,
    note: 'Surplus survives the winter.',
  },
  {
    key: 'herding',
    name: 'Herding',
    era: 0,
    pre: [],
    w: 1.5,
    food: 0.5,
    note: 'Grass becomes food on the hoof.',
  },
  {
    key: 'boats',
    name: 'Boats',
    era: 0,
    pre: [],
    w: 1.2,
    sail: 4,
    trade: 0.1,
    where: 'coast',
    note: 'Short crossings between near shores.',
  },
  {
    key: 'irrigation',
    name: 'Irrigation',
    era: 1,
    pre: ['farming'],
    w: 1.4,
    food: 0.9,
    where: 'river',
    note: 'Rivers feed many more, and someone must run the ditches.',
  },
  {
    key: 'bronze',
    name: 'Bronze working',
    era: 1,
    pre: ['pottery'],
    w: 1.2,
    mil: 0.35,
    needs: R.Copper,
    where: 'ore',
    note: 'Copper makes blades and warrior elites.',
  },
  {
    key: 'writing',
    name: 'Writing',
    era: 1,
    pre: ['pottery'],
    w: 0.7,
    reach: 3.5,
    note: 'Orders and debts outlive those who gave them.',
  },
  {
    key: 'wheel',
    name: 'The wheel',
    era: 1,
    pre: ['herding'],
    w: 1,
    reach: 2,
    trade: 0.15,
    note: 'Carts, then chariots.',
  },
  {
    key: 'riding',
    name: 'Horse riding',
    era: 1,
    pre: ['herding', 'wheel'],
    w: 0.9,
    mil: 0.3,
    reach: 2,
    needs: R.Horses,
    where: 'horse',
    note: 'The steppe becomes a highway.',
  },
  {
    key: 'sailing',
    name: 'Sailing',
    era: 1,
    pre: ['boats'],
    w: 1,
    sail: 5,
    trade: 0.25,
    where: 'coast',
    note: 'Wind replaces oars.',
  },
  {
    key: 'masonry',
    name: 'Masonry',
    era: 1,
    pre: ['pottery'],
    w: 1,
    def: 0.35,
    note: 'Walls that armies must sit in front of.',
  },
  {
    key: 'iron',
    name: 'Iron working',
    era: 2,
    pre: ['bronze'],
    w: 0.8,
    mil: 0.35,
    food: 0.35,
    needs: R.Iron,
    where: 'ore',
    note: 'Cheap metal arms the many.',
  },
  {
    key: 'plough',
    name: 'Heavy plough',
    era: 2,
    pre: ['iron', 'herding'],
    w: 0.9,
    food: 0.7,
    note: 'Opens the heavy soils.',
  },
  {
    key: 'coinage',
    name: 'Coinage',
    era: 2,
    pre: ['writing', 'bronze'],
    w: 0.8,
    trade: 0.3,
    reach: 1,
    note: 'Trust between strangers, stamped with a face.',
  },
  {
    key: 'law',
    name: 'Written law',
    era: 2,
    pre: ['writing'],
    w: 0.7,
    reach: 2.5,
    note: 'Rule by more than a strong arm.',
  },
  {
    key: 'philosophy',
    name: 'Philosophy',
    era: 3,
    pre: ['law'],
    w: 0.6,
    note: 'People ask why the king is king.',
  },
  {
    key: 'roads',
    name: 'Paved roads',
    era: 3,
    pre: ['masonry', 'wheel', 'law'],
    w: 0.6,
    reach: 4,
    trade: 0.2,
    note: 'The centre can reach the edge.',
  },
  {
    key: 'math',
    name: 'Mathematics',
    era: 3,
    pre: ['writing', 'masonry'],
    w: 0.6,
    trade: 0.1,
    note: 'Siege engines, calendars, accounts.',
  },
  {
    key: 'triremes',
    name: 'War fleets',
    era: 3,
    pre: ['sailing', 'bronze'],
    w: 0.6,
    sail: 4,
    mil: 0.1,
    where: 'coast',
    note: 'The sea can be owned.',
  },
  {
    key: 'steel',
    name: 'Steel',
    era: 4,
    pre: ['iron', 'math'],
    w: 0.5,
    mil: 0.35,
    needs: R.Iron,
    note: 'Armour for those who can pay.',
  },
  {
    key: 'stirrup',
    name: 'Stirrups',
    era: 4,
    pre: ['riding', 'iron'],
    w: 0.5,
    mil: 0.3,
    needs: R.Horses,
    where: 'horse',
    note: 'Cavalry that can shock.',
  },
  {
    key: 'rotation',
    name: 'Crop rotation',
    era: 4,
    pre: ['plough'],
    w: 0.5,
    food: 0.9,
    note: 'The land rests and gives more.',
  },
  {
    key: 'castles',
    name: 'Castles',
    era: 4,
    pre: ['masonry', 'steel'],
    w: 0.5,
    def: 0.45,
    note: 'Every lord a small state.',
  },
  {
    key: 'compass',
    name: 'Compass',
    era: 4,
    pre: ['math', 'triremes'],
    w: 0.4,
    sail: 6,
    trade: 0.2,
    where: 'coast',
    note: 'Open water stops being a wall.',
  },
  {
    key: 'universities',
    name: 'Universities',
    era: 4,
    pre: ['philosophy', 'math'],
    w: 0.4,
    note: 'Knowledge gets an address.',
  },
  {
    key: 'gunpowder',
    name: 'Gunpowder',
    era: 5,
    pre: ['steel', 'universities'],
    w: 0.35,
    mil: 0.6,
    note: 'Walls and horsemen stop being enough.',
  },
  {
    key: 'printing',
    name: 'Printing',
    era: 5,
    pre: ['universities', 'coinage'],
    w: 0.35,
    reach: 3,
    note: 'Ideas get cheap, and heresies with them.',
  },
  {
    key: 'banking',
    name: 'Banking',
    era: 5,
    pre: ['coinage', 'math'],
    w: 0.35,
    trade: 0.45,
    note: 'Wars on credit.',
  },
  {
    key: 'ocean',
    name: 'Ocean ships',
    era: 5,
    pre: ['compass', 'steel'],
    w: 0.35,
    sail: 14,
    trade: 0.3,
    where: 'coast',
    note: 'Every shore is a neighbour.',
  },
  {
    key: 'science',
    name: 'Scientific method',
    era: 5,
    pre: ['printing', 'philosophy'],
    w: 0.3,
    note: 'Doubt, organised.',
  },
  {
    key: 'enlighten',
    name: 'Rights of citizens',
    era: 6,
    pre: ['printing', 'science'],
    w: 0.3,
    note: 'Subjects start to call themselves a nation.',
  },
  {
    key: 'steam',
    name: 'Steam power',
    era: 6,
    pre: ['science', 'steel'],
    w: 0.3,
    food: 0.8,
    trade: 0.4,
    needs: R.Coal,
    note: 'Coal does the work of a million arms.',
  },
  {
    key: 'railways',
    name: 'Railways',
    era: 6,
    pre: ['steam'],
    w: 0.35,
    reach: 14,
    trade: 0.4,
    note: 'A continent crossed in days.',
  },
  {
    key: 'rifles',
    name: 'Rifled guns',
    era: 6,
    pre: ['gunpowder', 'steam'],
    w: 0.35,
    mil: 0.8,
    note: 'A few can hold off thousands.',
  },
  {
    key: 'medicine',
    name: 'Germ theory',
    era: 6,
    pre: ['science'],
    w: 0.3,
    food: 0.6,
    note: 'Plague loses most of its power.',
  },
  {
    key: 'telegraph',
    name: 'Telegraph',
    era: 6,
    pre: ['science', 'railways'],
    w: 0.35,
    reach: 10,
    note: 'News outruns armies.',
  },
  {
    key: 'electric',
    name: 'Electricity',
    era: 7,
    pre: ['telegraph'],
    w: 0.3,
    food: 0.7,
    trade: 0.4,
    note: 'Night becomes optional.',
  },
  {
    key: 'fertiliser',
    name: 'Synthetic fertiliser',
    era: 7,
    pre: ['electric', 'medicine'],
    w: 0.3,
    food: 3,
    note: 'Bread from the air.',
  },
  {
    key: 'flight',
    name: 'Powered flight',
    era: 7,
    pre: ['electric'],
    w: 0.3,
    mil: 0.7,
    reach: 8,
    sail: 8,
    needs: R.Oil,
    note: 'Borders gain a third dimension.',
  },
  {
    key: 'radio',
    name: 'Mass broadcasting',
    era: 7,
    pre: ['electric'],
    w: 0.3,
    reach: 6,
    note: 'One voice in every house.',
  },
  {
    key: 'computers',
    name: 'Computers',
    era: 8,
    pre: ['radio', 'flight'],
    w: 0.25,
    trade: 0.6,
    needs: R.Rare,
    note: 'Thought at the speed of light.',
  },
  {
    key: 'atom',
    name: 'The atom',
    era: 8,
    pre: ['flight', 'science'],
    w: 0.2,
    mil: 1.2,
    needs: R.Heavy,
    note: 'The power to end history.',
  },
  {
    key: 'space',
    name: 'Space flight',
    era: 8,
    pre: ['computers', 'atom'],
    w: 0.2,
    note: 'The first people leave the page.',
  },
  {
    key: 'fusion',
    name: 'Fusion power',
    era: 9,
    pre: ['atom', 'space'],
    w: 0.25,
    food: 0.6,
    trade: 0.5,
    note: 'A small tame sun in every city.',
  },
  {
    key: 'minds',
    name: 'Thinking machines',
    era: 9,
    pre: ['computers', 'space'],
    w: 0.25,
    trade: 0.4,
    note: 'The tools start asking the questions.',
  },
  {
    key: 'genes',
    name: 'Written life',
    era: 9,
    pre: ['computers', 'medicine'],
    w: 0.25,
    food: 1.5,
    note: 'Grain, plagues and grandchildren can all be edited.',
  },
  {
    key: 'orbit',
    name: NAME.orbit,
    era: 9,
    pre: ['fusion'],
    w: 0.22,
    trade: 0.5,
    note: 'New stars that rise on time, with laundry.',
  },
  {
    key: 'shield',
    name: 'Sky shields',
    era: 9,
    pre: ['minds', 'fusion'],
    w: 0.2,
    def: 0.8,
    note: 'The silos are still full. They just matter less.',
  },
  {
    key: 'towers',
    name: 'Grown food',
    era: 10,
    pre: ['genes', 'fusion'],
    w: 0.2,
    food: 4,
    note: 'Bread without fields, and meat that never had a mother.',
  },
  {
    key: 'weather',
    name: 'Weather craft',
    era: 10,
    pre: ['orbit', 'minds'],
    w: 0.2,
    food: 1.5,
    note: 'Rain by appointment.',
  },
  {
    key: 'lift',
    name: 'The sky ladder',
    era: 10,
    pre: ['orbit'],
    w: 0.2,
    trade: 0.8,
    reach: 12,
    note: 'A rope to heaven, with a timetable.',
  },
  {
    key: 'drives',
    name: NAME.starDrives,
    era: 10,
    pre: ['lift', 'minds'],
    w: 0.18,
    note: 'The nearest star is now a long marriage away.',
  },
  {
    key: 'gate',
    name: 'The open door',
    era: 10,
    pre: ['drives', 'weather'],
    w: 0.12,
    trade: 1,
    note: 'Step through, and the sun is the wrong colour.',
  },
  // Only where there is mana. See nature.ts.
  {
    key: 'sight',
    name: 'Second sight',
    era: 1,
    pre: ['pottery'],
    w: 1,
    food: 0.15,
    off: true,
    mana: true,
    note: 'Some children can see the lines in the ground.',
  },
  {
    key: 'wards',
    name: 'Wards',
    era: 2,
    pre: ['sight', 'masonry'],
    w: 0.8,
    def: 0.35,
    off: true,
    mana: true,
    note: 'A wall that is not there, until you walk into it.',
  },
  {
    key: 'charms',
    name: 'Healing charms',
    era: 2,
    pre: ['sight', 'writing'],
    w: 0.7,
    food: 0.4,
    off: true,
    mana: true,
    note: 'Mothers live, and so do most of the children.',
  },
  {
    key: 'battle',
    name: 'Battle magic',
    era: 3,
    pre: ['wards', 'math'],
    w: 0.6,
    mil: 0.5,
    needs: R.Gems,
    off: true,
    mana: true,
    note: 'One tired mage is worth a hundred spears.',
  },
  {
    key: 'golem',
    name: 'Walking stone',
    era: 4,
    pre: ['battle', 'steel'],
    w: 0.5,
    food: 0.8,
    mil: 0.2,
    off: true,
    mana: true,
    note: 'It ploughs, carries and guards, and never asks why.',
  },
  {
    key: 'gates',
    name: 'Standing gates',
    era: 5,
    pre: ['golem', 'universities'],
    w: 0.35,
    reach: 12,
    trade: 0.4,
    needs: R.Gems,
    off: true,
    mana: true,
    note: 'Two arches, a thousand miles, one step.',
  },
  {
    key: 'unquiet',
    name: 'The unquiet dead',
    era: 6,
    pre: ['gates', 'science'],
    w: 0.25,
    mil: 0.7,
    off: true,
    mana: true,
    note: 'The army no longer needs to recruit.',
  },
];
export const TECHS: Tech[] = T.map((t, id) => ({ ...t, id }));
export const TK: Record<string, number> = Object.fromEntries(TECHS.map(t => [t.key, t.id]));
export const PRE: number[][] = TECHS.map(t => t.pre.map(p => TK[p]));
export const NT = TECHS.length;
// Knowledge is two 32-bit masks. The bounds check keeps the split in one place.
export const has = (k0: number, k1: number, t: number) =>
  (t < 32 ? (k0 >>> t) & 1 : (k1 >>> (t - 32)) & 1) === 1;
export const bitcount = (v: number) => {
  v -= (v >>> 1) & 0x55555555;
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};
/** What has to be known before a country looks as if it had come so far, whatever else it knows. */
const LOOKS: [number, string][] = [
  [7, 'wheel'],
  [10, 'iron'],
  [19, 'roads'],
  [24, 'gunpowder'],
  [28, 'steam'],
  [35, 'electric'],
  [41, 'computers'],
];
const ARCANE = TECHS.filter(t => t.mana).map(t => t.id);
/**
 * How far a country has come, for drawings: the number of plain crafts it knows. Magic does not count, and nobody gets
 * engines for being good at other things.
 */
export function standing(k0: number, k1: number): number {
  let n = bitcount(k0) + bitcount(k1);
  for (const t of ARCANE) if (has(k0, k1, t)) n--;
  for (const [from, key] of LOOKS) if (n >= from && !has(k0, k1, TK[key])) return from - 1;
  return n;
}
export const canLearn = (k0: number, k1: number, t: number) => {
  if (TECHS[t].off) return false;
  // What does not exist here cannot be asked for first.
  for (const p of PRE[t]) if (!has(k0, k1, p) && !TECHS[p].off) return false;
  return true;
};
export const mask = (keys: string[]): [number, number] => {
  let a = 0;
  let b = 0;
  for (const k of keys) {
    const t = TK[k];
    if (t < 32) a |= 1 << t;
    else b |= 1 << (t - 32);
  }
  return [a >>> 0, b >>> 0];
};
export const eraOf = (k0: number, k1: number) => {
  const c = new Array(ERAS.length).fill(0);
  for (const t of TECHS) if (has(k0, k1, t.id)) c[t.era]++;
  let e = 0;
  for (let i = 1; i < c.length; i++) if (c[i] >= 2) e = i;
  return e;
};
