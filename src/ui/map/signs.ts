// Which icons each map shows. Every map answers one question, so by itself it shows only what belongs to that question. The
// player may switch each kind on or off, for each map apart, and the choice is kept in this browser.
// A new kind of icon is one line in SIGNS and a question to `shows` where it is drawn.
import type { MapMode } from '../../render/paint';
import { RULES } from '../../sim/rules/list';
import { E } from '../engine';
import { recall, remember, type Switch } from '../settings';

export interface SignLine {
  key: string;
  name: string;
  note: string;
  /** The maps that show it unless the player says otherwise. */ on: readonly MapMode[];
  /** It can be seen on the map of the night as well. */ night?: boolean;
  /** The setting that turns it off everywhere. */ needs?: Switch;
  /** Not an icon. It stays when all icons are hidden. */ word?: boolean;
}
const EVERY: readonly MapMode[] = [
  'live',
  'realms',
  'cultures',
  'tongues',
  'faiths',
  'knowledge',
  'people',
  'unrest',
  'trade',
  'land',
  'night',
  'rule',
  'money',
  'heights',
  'goods',
  'climate',
  'winds',
];
const NEAR = 'Seen from close by';
export const SIGNS = [
  { key: 'towns', name: 'Towns', note: 'Pictures instead of dots', on: ['live'] },
  {
    key: 'temples',
    name: 'Temples',
    note: 'With the colour of their faith',
    on: ['live', 'faiths', 'cultures'],
  },
  {
    key: 'learning',
    name: 'Places of learning',
    note: 'Libraries, schools and such',
    on: ['live', 'knowledge'],
  },
  {
    key: 'works',
    name: 'Other great works',
    note: 'Gardens, harbours and monuments',
    on: ['live', 'cultures'],
  },
  { key: 'forts', name: 'Forts', note: 'And long walls', on: ['live', 'realms'], night: true },
  {
    key: 'armies',
    name: 'Armies and battles',
    note: 'With the roads they are fed by',
    on: ['live', 'realms'],
    night: true,
  },
  {
    key: 'unrest',
    name: 'Strikes and outlaws',
    note: 'Where the peace is broken',
    on: ['live', 'unrest'],
    night: true,
  },
  { key: 'roads', name: 'Roads and sea lanes', note: 'Thicker where more goes along', on: ['live', 'trade'] },
  {
    key: 'carts',
    name: 'Carts, ships and trains',
    note: 'The traders themselves',
    on: ['live'],
    night: true,
    needs: 'figures',
  },
  {
    key: 'air',
    name: 'Aircraft and satellites',
    note: 'Once there are any',
    on: ['live'],
    night: true,
    needs: 'figures',
  },
  { key: 'folk', name: 'Travellers and camps', note: 'People on the move', on: ['live'], night: true },
  { key: 'wild', name: 'Animals and fish', note: NEAR, on: ['live'], needs: 'wild' },
  { key: 'lairs', name: 'Lairs', note: 'Beasts with a name of their own', on: ['live'] },
  { key: 'spirits', name: 'Spirits and the dead', note: 'And half gods', on: ['live'], night: true },
  {
    key: 'ruins',
    name: 'Ruins and strange places',
    note: 'What is left of something',
    on: ['live'],
    night: true,
  },
  { key: 'woods', name: 'Trees and fields', note: NEAR, on: ['live'] },
  { key: 'peaks', name: 'Mountain tops', note: 'With their names and heights', on: ['heights'] },
  { key: 'still', name: RULES.still.name, note: 'And since when', on: ['knowledge'] },
  {
    key: 'names',
    name: 'Names of towns',
    note: 'With a dot where each lies',
    on: EVERY,
    night: true,
    word: true,
  },
] as const satisfies readonly SignLine[];
export type Sign = (typeof SIGNS)[number]['key'];

/** What the player chose for one map. What is not in it is as the map has it. */
interface Chosen {
  bare?: boolean;
  own?: Partial<Record<Sign, boolean>>;
}
const KEY = 'icons';
type All = Partial<Record<MapMode, Chosen>>;
const chosen = (mode: MapMode): Chosen => recall<All>(KEY, {})[mode] ?? {};
const choose = (mode: MapMode, c: Chosen) => remember(KEY, { ...recall<All>(KEY, {}), [mode]: c });
const LINES = new Map<Sign, SignLine>(SIGNS.map(s => [s.key, s]));

/** The kinds that can be shown on a map, those that belong to it first. */
export function offered(mode: MapMode): (SignLine & { key: Sign })[] {
  const all: readonly (SignLine & { key: Sign })[] = SIGNS;
  const fits = all.filter(s => mode !== 'night' || s.night);
  return [...fits.filter(s => s.on.includes(mode)), ...fits.filter(s => !s.on.includes(mode))];
}
/** What is ticked for a map, whether or not its icons are hidden at the moment. */
export const ticked = (mode: MapMode, k: Sign): boolean =>
  chosen(mode).own?.[k] ?? LINES.get(k)!.on.includes(mode);
/** All icons of a map are hidden. */
export const hidden = (mode: MapMode) => !!chosen(mode).bare;
/** The player changed something about a map. */
export const altered = (mode: MapMode) => !!recall<All>(KEY, {})[mode];

export const tick = (mode: MapMode, k: Sign, v: boolean) =>
  choose(mode, { ...chosen(mode), own: { ...chosen(mode).own, [k]: v } });
export const hideAll = (mode: MapMode, bare: boolean) => choose(mode, { ...chosen(mode), bare });
/** Back to what the map shows by itself. */
export function asItWas(mode: MapMode) {
  const { [mode]: _, ...rest } = recall<All>(KEY, {});
  remember(KEY, rest);
}
/** Whether a kind is shown on a map. */
export function shownOn(mode: MapMode, k: Sign): boolean {
  const line = LINES.get(k)!;
  if (mode === 'night' && !line.night) return false;
  if (hidden(mode) && !line.word) return false;
  return ticked(mode, k);
}
/** Ask this while drawing, also every frame: `if (shows('ruins')) …`. The title page has nobody to choose for it. */
export const shows = (k: Sign): boolean =>
  E.screen === 'title' ? LINES.get(k)!.on.includes('live') : shownOn(E.mode, k);
/** Great works by their kind. The rest stand under one heading. */
export const signOfWork = (kind: string): Sign =>
  kind === 'temple' ? 'temples' : kind === 'learning' ? 'learning' : 'works';
/** Changes when the player changes what this map shows. */
export const signsKey = () => JSON.stringify(recall<All>(KEY, {})[E.mode] ?? 0);
