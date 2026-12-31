// What pictures of everyday things are called. A title is put together from who lives in the town and works there, what
// they do all day, the hour, the weather and the season of that country. So a harbour in the cold paints other things than
// a market in the desert, and nobody reads a letter where nobody can write.
import { chance, pick, wpick } from '../rng';
import { TK } from '../tech';
import { B, WORKERS, a, look, open, type Rule } from '../trades';
import type { City, World } from '../types';

/** What people are caught doing when they are not at work. */
const IDLE: Rule<string>[] = [
  ['asleep at noon', s => s.hot],
  ['warming both hands', s => s.cold],
  ['waiting for the rain to stop', s => s.wet],
  ['waiting for rain', s => s.dry],
  ['watching a ship leave', s => s.sea && s.can(TK.sailing)],
  ['with somebody else’s child'],
  ['who has just sat down'],
  ['hearing the news'],
  ['not talking'],
  ['reading a letter', s => s.can(TK.writing) && s.can(TK.philosophy)],
  ['dividing one loaf', s => s.hungry],
  ['on the last tram', s => s.can(TK.electric) && s.large],
];
const HOURS: Rule<string>[] = [
  ['before sunrise'],
  ['in the evening'],
  ['by one lamp'],
  ['at low tide', s => s.sea],
  ['in the shade', s => s.hot],
  ['in the first snow', s => s.cold],
  ['after the harvest', s => !s.cold && !s.dry],
  ['on a market day', s => s.large],
  ['in smoke', s => s.can(TK.steam) && s.large],
];
const COUNT = ['Two', 'Three', 'Four'];
/** A time of day or year as this town knows it: by one lamp, in the first snow. */
export const hour = (w: World, c: City): string => pick(w, open(HOURS, look(w, c)));
/** People of the town, seen by one of them. */
export function everyday(w: World, c: City): string {
  const s = look(w, c);
  const [one, many, does, thing] = pick(w, open(WORKERS, s));
  const several = chance(w, 0.4);
  const who = several ? `${pick(w, COUNT)} ${many}` : a(one).replace(/^a/, 'A');
  const way = wpick(w, [0, 1, 2, 3], k => 3 - 0.7 * k);
  if (way === 0) return `${who} ${does} ${thing}`;
  if (way === 1) return `${who} ${pick(w, open(IDLE, s))}`;
  if (way === 2) return `${who} ${pick(w, open(HOURS, s))}`;
  return `The ${one}’s ${pick(w, ['wife', 'daughter', 'hands', 'table', 'debts'])}`;
}
const PLACES: Rule<string>[] = [
  ['The field behind the house', s => s.biome !== B.Desert && s.biome !== B.Ice],
  ['Dunes', s => s.biome === B.Desert],
  ['The one tree', s => s.biome === B.Desert || s.biome === B.Steppe || s.biome === B.Savanna],
  ['Grass to the edge of the world', s => s.biome === B.Steppe || s.biome === B.Grass],
  ['Birches', s => s.biome === B.Taiga],
  ['The wood where nobody goes', s => s.biome === B.Woods || s.biome === B.Rain],
  ['Reeds', s => s.biome === B.Marsh || s.river],
  ['The pass', s => s.biome === B.Hills],
  ['The slope with the goats', s => s.biome === B.Hills || s.biome === B.Dry],
  ['Rocks and foam', s => s.sea],
  ['The bend in the river', s => s.river],
  ['The road home'],
  ['The last house'],
  ['A neighbour’s wall'],
  ['Where the path divides'],
  ['The ford', s => s.river && !s.can(TK.masonry)],
  ['The old bridge', s => s.river && s.can(TK.masonry)],
  ['Chimneys', s => s.can(TK.steam)],
  ['The line to the north', s => s.can(TK.railways)],
];
const WEATHER: Rule<string>[] = [
  ['with rain coming', s => !s.dry],
  ['under dust', s => s.dry],
  ['in white heat', s => s.hot],
  ['under snow', s => s.cold],
  ['with birds'],
  ['before a storm'],
  ['in fog', s => s.sea || s.river || s.biome === B.Marsh],
  ['in the last light'],
  ['in a year without rain', s => s.hungry && s.dry],
];
/** A spot outside a town, without the weather. */
export const place = (w: World, c: City): string => pick(w, open(PLACES, look(w, c)));
/** The country around a town. */
export function country(w: World, c: City): string {
  const s = look(w, c);
  const place = pick(w, open(PLACES, s));
  return chance(w, 0.25) ? place : `${place}, ${pick(w, open(WEATHER, s))}`;
}
/** A view of the town itself, from where one can really stand. */
export function view(w: World, c: City): string {
  const s = look(w, c);
  const from = pick(w, open<string>([
    ['the road'],
    ['the water', q => q.sea || q.river],
    ['the hill', q => q.biome === B.Hills],
    ['the dunes', q => q.biome === B.Desert],
    ['a roof', q => q.large],
    ['the railway', q => q.can(TK.railways)],
    ['the air', q => q.can(TK.flight)],
    ['the fields', q => q.biome === B.Grass || q.biome === B.Woods],
  ], s));
  return chance(w, 0.6) ? `${c.name} from ${from}` : `${c.name}, ${pick(w, open(HOURS, s))}`;
}
/** Knots and stripes, named by whoever sells them. */
export function patterned(w: World, c: City): string {
  const s = look(w, c);
  const [one] = pick(w, open(WORKERS, s));
  return pick(w, [`The ${one}’s knot`, `${c.name} border`, `For a ${s.large ? 'rich' : 'cold'} floor`, `Pattern number ${2 + Math.floor((c.founded + w.year) % 90)}`, 'Untitled']);
}
