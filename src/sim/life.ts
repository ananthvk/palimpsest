// What living things and minerals are, on any world. These are descriptions with numbers in them. The simulation reads
// the numbers, the encyclopedia reads the words, and `src/render/life.ts` draws the pictures from the same record.
import { hash, pick, rint, rnd, type HasRng } from './rng';
import { B, R } from './kinds';

export type Hide = 'fur' | 'scales' | 'feathers' | 'skin' | 'plates';
export type Mark = 'plain' | 'spots' | 'stripes' | 'bands' | 'belly' | 'mask';
/** A body plan. Lengths are in units of trunk length. */
export interface Body { legs: number; leg: number; foot: 'paw' | 'hoof' | 'claw' | 'pad' | 'fin'; girth: number; neck: number; head: number; snout: number; eyes: number; ears: number; horns: number; horn: 'none' | 'point' | 'curl' | 'branch' | 'single' | 'tusk'; tail: number; brush: number; wings: number; fins: number; crest: number; shag: number; arch: number; hands: boolean; hide: Hide; mark: Mark; c1: number; c2: number; c3: number }
export type Diet = 'plants' | 'meat' | 'anything' | 'drift';
export interface Beast { id: number; name: string; parent: number; born: number; died: number; body: Body; biomes: number[]; sea: boolean; size: number; diet: Diet; herd: number; wits: number; temper: number; tame: number; ride: boolean; life: number; folk?: number; monster?: Monster; ways: string[] }
export interface Monster { power: number; hoards: boolean; does: string; weak: string }
export type Form = 'tree' | 'fir' | 'palm' | 'bush' | 'grass' | 'cactus' | 'fern' | 'cap' | 'vine' | 'flower' | 'weed';
export interface Plant { id: number; name: string; form: Form; biomes: number[]; height: number; seed: number; angle: number; depth: number; leaf: number; bark: number; bloom: number; fruit: number; shape: number; use: '' | 'grain' | 'fruit' | 'timber' | 'spice' | 'dye' | 'drink' | 'medicine' | 'mana'; gives: number; ways: string[] }
export interface Matter { role: number; name: string; kind: 'metal' | 'gem' | 'stone' | 'fuel' | 'salt'; color: number; shine: number; sides: number; spread: number; hard: number; heat: number; common: number; glow: number; ways: string[] }
/** The thinking kinds. On Earth there is one. */
export interface Folk { name: string; many: string; beast: number; skin: number[]; ear: number; horn: number; brow: number; eye: number; tall: number; life: number; breed: number; fit: number[]; tr: number[]; ways: string[] }

const BODY: Body = { legs: 4, leg: 0.6, foot: 'paw', girth: 0.42, neck: 0.25, head: 0.3, snout: 0.5, eyes: 2, ears: 0.4, horns: 0, horn: 'none', tail: 0.5, brush: 0.2, wings: 0, fins: 0, crest: 0, shag: 0, arch: 0, hands: false, hide: 'fur', mark: 'plain', c1: 0x8a6a4a, c2: 0xd9c5a0, c3: 0x3a2d24 };
const b = (o: Partial<Body>): Body => ({ ...BODY, ...o });
type BRow = [string, Partial<Body>, number[], number, Diet, number, number, number, number, boolean, number, string[]];
const { Tundra, Taiga, Forest, Grass, Steppe, Desert, Savanna, Jungle, Mountain, Marsh, Mediterranean, Ice, Ocean, Shallows } = { Tundra: B.Tundra, Taiga: B.Taiga, Forest: B.Forest, Grass: B.Grass, Steppe: B.Steppe, Desert: B.Desert, Savanna: B.Savanna, Jungle: B.Jungle, Mountain: B.Mountain, Marsh: B.Marsh, Mediterranean: B.Mediterranean, Ice: B.Ice, Ocean: B.Ocean, Shallows: B.Shallows };
// name, body, biomes, size in metres, diet, herd, wits, temper, tame, ride, years, ways
const EARTH_BEASTS: BRow[] = [
  ['Horse', { leg: 0.85, foot: 'hoof', neck: 0.55, head: 0.32, snout: 0.8, ears: 0.35, tail: 0.6, brush: 1, crest: 0.5, c1: 0x8b5a3a, c2: 0xb98a5e, c3: 0x2a1d16 }, [Steppe, Grass], 2.4, 'plants', 0.8, 0.5, 0.2, 0.9, true, 25, ['Runs first and wonders why later', 'A band follows its oldest mare']],
  ['Ox', { leg: 0.55, foot: 'hoof', girth: 0.55, neck: 0.25, snout: 0.7, horns: 2, horn: 'point', tail: 0.6, brush: 0.4, c1: 0x6d4a34, c2: 0xa88462, c3: 0x2a1d16 }, [Grass, Savanna, Forest], 2.5, 'plants', 0.8, 0.3, 0.3, 0.9, false, 20, ['Pulls anything it is tied to', 'Its strength made the plough worth inventing']],
  ['Sheep', { leg: 0.45, foot: 'hoof', girth: 0.55, neck: 0.2, horns: 2, horn: 'curl', tail: 0.15, shag: 0.9, c1: 0xe8e0cd, c2: 0xe8e0cd, c3: 0x3a2d24 }, [Mountain, Grass, Mediterranean], 1.3, 'plants', 1, 0.2, 0.1, 1, false, 11, ['Where one goes, all go', 'Its coat can be taken every spring']],
  ['Camel', { leg: 0.9, foot: 'pad', neck: 0.75, girth: 0.45, snout: 0.7, tail: 0.4, arch: 1, c1: 0xc79a62, c2: 0xe0c08c, c3: 0x5a4028 }, [Desert, Steppe], 3, 'plants', 0.6, 0.4, 0.4, 0.7, true, 40, ['Drinks once and remembers it for a week', 'Holds grudges longer than most kings']],
  ['Wolf', { leg: 0.6, snout: 0.9, neck: 0.3, ears: 0.6, tail: 0.5, brush: 0.8, shag: 0.4, mark: 'belly', c1: 0x7d7a72, c2: 0xd5cfc2, c3: 0x2f2b28 }, [Taiga, Forest, Tundra, Steppe], 1.5, 'meat', 0.7, 0.7, 0.6, 0.6, false, 12, ['Hunts in families', 'The ones that stayed by the fire became something else']],
  ['Bear', { leg: 0.42, girth: 0.6, neck: 0.18, head: 0.36, snout: 0.6, ears: 0.35, tail: 0.08, shag: 0.6, foot: 'claw', c1: 0x5d4230, c2: 0x8a6a4a, c3: 0x241a14 }, [Taiga, Forest, Mountain], 2.3, 'anything', 0.05, 0.6, 0.6, 0, false, 28, ['Sleeps through what it dislikes, chiefly winter', 'Knows every berry and every beehive']],
  ['Deer', { leg: 0.9, foot: 'hoof', girth: 0.36, neck: 0.5, horns: 2, horn: 'branch', ears: 0.6, tail: 0.12, mark: 'spots', c1: 0xa8713f, c2: 0xe9dcc0, c3: 0x3a2d24 }, [Forest, Taiga], 1.9, 'plants', 0.6, 0.35, 0.1, 0.2, false, 15, ['Grows a new crown each year and drops it each winter']],
  ['Reindeer', { leg: 0.75, foot: 'hoof', girth: 0.45, neck: 0.4, horns: 2, horn: 'branch', shag: 0.6, tail: 0.1, mark: 'belly', c1: 0x7a6a5a, c2: 0xe8e2d4, c3: 0x2f2b28 }, [Tundra, Taiga], 2, 'plants', 1, 0.3, 0.1, 0.8, true, 15, ['Walks further in a year than most armies in a reign']],
  ['Elephant', { leg: 0.65, foot: 'pad', girth: 0.68, neck: 0.1, head: 0.5, snout: 2.2, ears: 1.6, horns: 2, horn: 'tusk', tail: 0.4, brush: 0.2, hide: 'skin', c1: 0x8a8580, c2: 0xa39d96, c3: 0x4a4642 }, [Savanna, Jungle], 6, 'plants', 0.7, 0.85, 0.4, 0.4, true, 65, ['Visits its dead', 'Remembers a dry year better than any scribe']],
  ['Lion', { leg: 0.55, snout: 0.5, neck: 0.25, head: 0.36, ears: 0.3, tail: 0.8, brush: 0.4, shag: 0.2, crest: 1, c1: 0xc9964f, c2: 0xe9cf9c, c3: 0x5b3a1e }, [Savanna, Steppe], 2, 'meat', 0.6, 0.55, 0.8, 0, false, 14, ['Sleeps twenty hours and rules the other four']],
  ['Tiger', { leg: 0.5, snout: 0.5, head: 0.36, ears: 0.3, tail: 0.85, mark: 'stripes', c1: 0xd0803a, c2: 0xf3e6cd, c3: 0x241a14 }, [Jungle, Taiga], 2.3, 'meat', 0, 0.55, 0.85, 0, false, 15, ['Seen far less often than it sees you']],
  ['Gazelle', { leg: 1, foot: 'hoof', girth: 0.32, neck: 0.5, horns: 2, horn: 'point', ears: 0.5, tail: 0.15, mark: 'belly', c1: 0xc7955b, c2: 0xf3e6cd, c3: 0x5b3a1e }, [Savanna, Desert, Steppe], 1.1, 'plants', 0.9, 0.25, 0.05, 0.1, false, 11, ['Jumps straight up to show it is not worth chasing']],
  ['Giraffe', { leg: 1.5, foot: 'hoof', girth: 0.45, neck: 1.9, head: 0.28, snout: 0.8, horns: 2, horn: 'point', tail: 0.5, brush: 0.4, mark: 'spots', c1: 0xdfb36a, c2: 0x9a5f30, c3: 0x5b3a1e }, [Savanna], 4.5, 'plants', 0.5, 0.3, 0.1, 0.1, false, 25, ['Eats what nobody else can reach, and looks down on the rest']],
  ['Monkey', { leg: 0.7, girth: 0.32, neck: 0.12, head: 0.4, snout: 0.35, ears: 0.4, tail: 1.4, hands: true, mark: 'mask', c1: 0x7a5a3e, c2: 0xe0c6a0, c3: 0x33261c }, [Jungle, Savanna], 0.6, 'anything', 0.9, 0.85, 0.3, 0.3, false, 25, ['Steals for the pleasure of it', 'Washes its food, then its friends']],
  ['Hare', { leg: 0.6, girth: 0.5, neck: 0.12, head: 0.42, snout: 0.35, ears: 1.5, tail: 0.1, arch: 0.4, c1: 0xa58a68, c2: 0xe9dcc0, c3: 0x33261c }, [Grass, Tundra, Steppe, Mediterranean], 0.5, 'plants', 0.2, 0.2, 0, 0.4, false, 6, ['Has never once walked in a straight line']],
  ['Boar', { leg: 0.4, foot: 'hoof', girth: 0.55, neck: 0.12, head: 0.42, snout: 1, horns: 2, horn: 'tusk', ears: 0.4, tail: 0.25, shag: 0.4, crest: 0.4, c1: 0x5b4a3c, c2: 0x7d6a56, c3: 0x241a14 }, [Forest, Mediterranean, Marsh], 1.4, 'anything', 0.5, 0.6, 0.6, 0.8, false, 14, ['Ploughs a field in a night, badly']],
  ['Crocodile', { leg: 0.22, girth: 0.32, neck: 0.12, head: 0.42, snout: 1.5, ears: 0, tail: 1.3, foot: 'claw', hide: 'scales', crest: 0.5, c1: 0x66704e, c2: 0xc9c08c, c3: 0x2f3526 }, [Marsh, Jungle], 4, 'meat', 0.2, 0.25, 0.8, 0, false, 60, ['Has seen no reason to change in eighty million years']],
  ['Serpent', { legs: 0, girth: 0.09, neck: 0.1, head: 0.13, snout: 0.7, ears: 0, tail: 1.6, hide: 'scales', mark: 'bands', c1: 0x7d8a4e, c2: 0x3f4a2c, c3: 0x1f2616 }, [Jungle, Desert, Savanna, Mediterranean], 2, 'meat', 0, 0.2, 0.5, 0.1, false, 15, ['Smells with its tongue and hears with its jaw']],
  ['Eagle', { legs: 2, leg: 0.4, foot: 'claw', girth: 0.42, neck: 0.18, head: 0.28, snout: 0.6, ears: 0, tail: 0.5, wings: 1, hide: 'feathers', mark: 'mask', c1: 0x5b4029, c2: 0xf0ead8, c3: 0xd9a322 }, [Mountain, Steppe, Tundra], 0.9, 'meat', 0, 0.45, 0.5, 0.4, false, 25, ['Keeps one mate, one nest and one opinion']],
  ['Heron', { legs: 2, leg: 1.4, foot: 'claw', girth: 0.34, neck: 1, head: 0.24, snout: 1.4, ears: 0, tail: 0.25, wings: 1, crest: 0.6, hide: 'feathers', c1: 0x8fa3ad, c2: 0xe8ecec, c3: 0x2f3b42 }, [Marsh, Shallows], 1, 'meat', 0.2, 0.3, 0.1, 0.1, false, 20, ['Can stand on one leg for longer than most truces last']],
  ['Fowl', { legs: 2, leg: 0.4, foot: 'claw', girth: 0.55, neck: 0.25, head: 0.25, snout: 0.4, ears: 0, tail: 0.6, brush: 1, wings: 0.5, crest: 0.6, hide: 'feathers', c1: 0xa8522e, c2: 0xd9a322, c3: 0xa8324a }, [Jungle, Forest], 0.4, 'anything', 0.6, 0.2, 0.2, 1, false, 7, ['Announces morning, and anything else that occurs to it']],
  ['Whale', { legs: 0, girth: 0.36, neck: 0, head: 0.4, snout: 0.3, ears: 0, tail: 0.6, fins: 1, hide: 'skin', mark: 'belly', c1: 0x49606e, c2: 0xcbd6d8, c3: 0x22323b }, [Ocean], 14, 'drift', 0.4, 0.8, 0.05, 0, false, 90, ['Sings one song a year and makes everyone learn it']],
  ['Shark', { legs: 0, girth: 0.26, neck: 0, head: 0.26, snout: 0.7, ears: 0, tail: 0.5, fins: 1, crest: 0.8, hide: 'skin', mark: 'belly', c1: 0x7d929c, c2: 0xe4eaea, c3: 0x33434b }, [Ocean, Shallows], 4, 'meat', 0.1, 0.3, 0.8, 0, false, 40, ['Older than trees']],
  ['Herring', { legs: 0, girth: 0.3, neck: 0, head: 0.24, snout: 0.3, ears: 0, tail: 0.35, fins: 1, hide: 'scales', mark: 'belly', c1: 0x5f8fa8, c2: 0xe8eeee, c3: 0x33434b }, [Shallows, Ocean], 0.3, 'drift', 1, 0.1, 0, 0, false, 12, ['Whole coasts live on its habit of arriving']],
  ['Seal', { legs: 0, girth: 0.42, neck: 0.1, head: 0.3, snout: 0.35, ears: 0, tail: 0.25, fins: 1, hide: 'fur', mark: 'spots', c1: 0x8b9094, c2: 0x5a6064, c3: 0x22282b }, [Shallows, Ice], 1.8, 'meat', 0.7, 0.6, 0.2, 0.2, false, 30, ['Clumsy on land, and does not care who sees']],
  ['Bee', { legs: 6, leg: 0.35, foot: 'claw', girth: 0.42, neck: 0.04, head: 0.32, snout: 0.15, eyes: 2, ears: 0.5, tail: 0.1, wings: 0.8, hide: 'fur', mark: 'bands', shag: 0.4, c1: 0xd9a322, c2: 0x33261c, c3: 0x33261c }, [Grass, Forest, Mediterranean, Savanna], 0.02, 'plants', 1, 0.3, 0.3, 0.7, false, 1, ['Dances directions to its sisters', 'Sixty thousand of them make one good decision']],
];
type PRow = [string, Form, number[], number, number, number, number, number, number, number, Plant['use'], number, string[]];
// name, form, biomes, height, angle, leaf, bark, bloom, fruit, shape, use, gives, ways
const EARTH_PLANTS: PRow[] = [
  ['Wheat', 'grass', [Grass, Mediterranean, Steppe], 1, 9, 0xb9b45c, 0xa89a4a, 0, 0xd9b850, 0.8, 'grain', 1, ['Domesticated people, some say, rather than the other way round']],
  ['Rice', 'grass', [Marsh, Jungle], 1.1, 16, 0x8fae52, 0x7d9a48, 0, 0xd9c578, 0.6, 'grain', 1.2, ['Wants its feet wet and its farmers patient']],
  ['Maize', 'grass', [Savanna, Grass], 2.2, 28, 0x6f9a48, 0x7d9a48, 0, 0xe0b040, 1, 'grain', 1.1, ['Cannot sow itself. It forgot how, thousands of years ago']],
  ['Oak', 'tree', [Forest], 24, 31, 0x5f8a45, 0x5b4532, 0, 0x8a6a3a, 0.7, 'timber', 1, ['Three hundred years growing, three hundred standing, three hundred dying']],
  ['Birch', 'tree', [Taiga, Forest], 18, 22, 0x9ab85a, 0xe4e2d8, 0, 0, 0.5, 'medicine', 0.4, ['First to arrive after a fire']],
  ['Fir', 'fir', [Taiga, Mountain], 35, 70, 0x2f5a4a, 0x4a3a2c, 0, 0x7a5a3a, 0.6, 'timber', 1.2, ['Bends under snow so that it need not break']],
  ['Olive', 'tree', [Mediterranean], 7, 38, 0x93a066, 0x7a6a52, 0, 0x4a4a32, 0.8, 'fruit', 0.9, ['Planted by people who mean to have grandchildren']],
  ['Vine', 'vine', [Mediterranean, Forest], 4, 34, 0x6f9a48, 0x5b4532, 0, 0x6a2f5a, 0.7, 'drink', 0.8, ['Does best in soil that is good for nothing else']],
  ['Date palm', 'palm', [Desert, Savanna], 18, 60, 0x6f9048, 0x8a6a48, 0, 0xa8602e, 0.7, 'fruit', 0.8, ['Its feet in water, its head in fire']],
  ['Acacia', 'tree', [Savanna], 9, 48, 0x7f8a45, 0x5a4630, 0xe8d27a, 0, 1, 'medicine', 0.4, ['Pays ants to keep giraffes away']],
  ['Saguaro', 'cactus', [Desert], 10, 80, 0x5f8a5a, 0x4a7048, 0xf3efe0, 0xa8324a, 0.6, '', 0, ['Grows its first arm at seventy']],
  ['Kapok', 'tree', [Jungle], 50, 26, 0x3f7d4a, 0x8a7f70, 0xe9cbd0, 0, 0.4, 'timber', 0.8, ['Holds a forest of its own in its branches']],
  ['Pepper', 'vine', [Jungle], 5, 30, 0x4f8d55, 0x5a6a3a, 0, 0x8a2f2a, 0.6, 'spice', 1, ['Oceans were crossed for this']],
  ['Indigo', 'bush', [Savanna, Jungle], 1.5, 30, 0x5f8a6a, 0x5a6a3a, 0x5a5fb0, 0, 0.5, 'dye', 1, ['Green until it is ruined, then blue for ever']],
  ['Tea', 'bush', [Forest, Mountain, Jungle], 2, 28, 0x3f7448, 0x5b4532, 0xf6f2e4, 0, 0.8, 'drink', 0.9, ['The leaf that kept clerks awake']],
  ['Cotton', 'bush', [Savanna, Steppe], 1.3, 32, 0x7a9a58, 0x6a5236, 0, 0xf6f4ec, 0.5, '', 0.7, ['Clouds with seeds in them']],
  ['Bracken', 'fern', [Forest, Taiga, Marsh], 1.4, 24, 0x6a9a4a, 0x5a6a3a, 0, 0, 0.6, '', 0, ['Was old when flowers were a novelty']],
  ['Fly agaric', 'cap', [Taiga, Forest], 0.2, 0, 0xc23a34, 0xf0e8d8, 0xf6f2e4, 0, 0.7, 'medicine', 0.3, ['A small red warning, often ignored']],
  ['Poppy', 'flower', [Mediterranean, Grass], 0.7, 20, 0x7a9a68, 0x7a9a58, 0xc8382e, 0, 0.5, 'medicine', 0.8, ['Takes away pain, and then takes the rest']],
  ['Reed', 'grass', [Marsh, Shallows], 3, 7, 0x8a9a58, 0x8a8a4a, 0, 0x7a5a3a, 0.3, '', 0.5, ['Roofs, boats, pens and flutes, all from one ditch']],
  ['Lichen', 'weed', [Tundra, Ice, Mountain], 0.04, 40, 0xb9c49a, 0x9aa88a, 0, 0xd98a3a, 0.6, 'dye', 0.4, ['Half fungus, half something else, wholly unhurried']],
  ['Kelp', 'weed', [Shallows, Ocean], 30, 14, 0x6a7a3a, 0x5a6a32, 0, 0x8a8a4a, 0.4, '', 0.3, ['A forest that leans with the tide']],
];
const M = (role: R, name: string, kind: Matter['kind'], color: number, shine: number, sides: number, spread: number, hard: number, heat: number, common: number, way: string): Matter => ({ role, name, kind, color, shine, sides, spread, hard, heat, common, glow: 0, ways: [way] });
export const EARTH_MATTER: Matter[] = [
  M(R.Copper, 'Copper', 'metal', 0xc07a4a, 0.8, 4, 0.9, 3, 1085, 1, 'Soft enough to beat cold, and pretty enough to start with'), M(R.Iron, 'Iron', 'metal', 0x6d6f73, 0.5, 4, 0.6, 5, 1538, 1, 'Common as dirt, once someone builds a fire hot enough'), M(R.Gold, 'Gold', 'metal', 0xe0b040, 1, 4, 0.8, 2.5, 1064, 0.3, 'Useless for tools and never short of buyers'), M(R.Silver, 'Silver', 'metal', 0xcfd6d8, 0.95, 5, 1, 2.6, 962, 0.4, 'Tarnishes, like the reputation of those who coin it'),
  M(R.Salt, 'Salt', 'salt', 0xf0ece4, 0.6, 4, 0.3, 2.2, 801, 1, 'The only rock people eat'), M(R.Gems, 'Ruby', 'gem', 0xb8283e, 1, 6, 0.4, 9, 2044, 0.2, 'A pebble that starts wars'), M(R.Marble, 'Marble', 'stone', 0xeae6de, 0.4, 5, 0.2, 3.5, 1339, 0.8, 'Old seabed, now waiting to be somebody'), M(R.Coal, 'Coal', 'fuel', 0x2b2b2e, 0.4, 5, 0.3, 2, 0, 1, 'A forest, pressed and put away'), M(R.Oil, 'Oil', 'fuel', 0x1d1a1f, 0.9, 0, 0, 0, 0, 0.6, 'Small sea creatures with a second career'),
];
export const earthBeasts = (): Beast[] => EARTH_BEASTS.map(([name, body, biomes, size, diet, herd, wits, temper, tame, ride, life, ways], id) => ({ id, name, parent: -1, born: 0, died: 0, body: b(body), biomes, sea: biomes.every(x => x <= 1), size, diet, herd, wits, temper, tame, ride, life, ways }));
export const earthPlants = (): Plant[] => EARTH_PLANTS.map(([name, form, biomes, height, angle, leaf, bark, bloom, fruit, shape, use, gives, ways], id) => ({ id, name, form, biomes, height, seed: hash(id, 77), angle, depth: 5, leaf, bark, bloom, fruit, shape, use, gives, ways }));
export const HUMAN: Folk = { name: 'human', many: 'humans', beast: -1, skin: [0xf0d2b6, 0xdba67c, 0xb67a50, 0x8a5636, 0x5e3a26], ear: 0, horn: 0, brow: 0, eye: 1, tall: 1.7, life: 1, breed: 1, fit: [], tr: [0, 0, 0, 0, 0, 0], ways: ['Walks on two legs, talks on every subject, and buries its dead with things they might need'] };

// ---- making new ones
/** Colours are worked in hue, strength and light. */
export function hue(h: number, s: number, l: number): number { h = ((h % 1) + 1) % 1; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = (t: number) => { t = ((t % 1) + 1) % 1; return Math.round(255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p)); }; return (f(h + 1 / 3) << 16) | (f(h) << 8) | f(h - 1 / 3); }
/** Words that belong to a whole world rather than to one of its peoples. */
export function wordsmith(seed: number): (g: HasRng, k?: number) => string {
  const g = { rng: hash(seed, 9191) | 0 }, C1 = ['b', 'd', 'f', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'w', 'z', 'th', 'sh', 'kr', 'dr', 'gl', 'sk', 'br', 'y'], V1 = ['a', 'e', 'i', 'o', 'u'], V2 = ['ae', 'ou', 'ia', 'ei', 'oo', 'y'], E1 = ['', '', 'n', 'r', 'l', 't', 'm', 'th', 'k', 'x', 'nd', 'rk'];
  const some = <T>(a: T[], n: number) => { const c = [...a], o: T[] = []; while (o.length < n) o.push(c.splice(rint(g, c.length), 1)[0]); return o; }, cs = some(C1, 11), v1 = some(V1, 3), vs = [...v1, ...v1, ...some(V2, 1)], es = some(E1, 6), had = new Set<string>();
  return (q, k = 2) => { for (let t = 0; ; t++) { let s = ''; const n = Math.max(1, k + (rnd(q) < 0.25 ? 1 : 0) - (rnd(q) < 0.15 && k > 1 ? 1 : 0)); for (let i = 0; i < n; i++) s += pick(q, cs) + pick(q, vs) + (i === n - 1 || rnd(q) < 0.25 ? pick(q, es) : ''); s = s[0].toUpperCase() + s.slice(1); if ((s.length > 3 && s.length < 10 && !had.has(s)) || t > 30) { had.add(s); return s; } } };
}
export const mutate = (g: HasRng, v: number, by: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v + (rnd(g) - 0.5) * 2 * by));
export const newBody = (o: Partial<Body>) => b(o);
