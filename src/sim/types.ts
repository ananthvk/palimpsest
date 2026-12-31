import type { Lair } from './beasts';
import type { Late } from './late';
import type { Wonder } from './wonders';
import type { Lang } from './language';
import type { Pan } from './pantheon';
import type { StaticMap, MapConfig } from './terrain';

export const TRAITS = ['Martial', 'Pious', 'Open', 'Ordered', 'Inventive', 'Seafaring'] as const;
export const enum T {
  Martial,
  Pious,
  Open,
  Order,
  Craft,
  Sea,
}

export interface Culture {
  id: number;
  /** The real people they come from, where names are real. See real/index.ts. */ root?: string;
  name: string;
  adj: string;
  lang: number;
  color: number;
  parents: number[];
  born: number;
  died: number;
  home: number;
  tr: number[];
  /** How they marry and inherit. See family/customs.ts. */ wed?: import('./family/customs').Custom;
  descent: 0 | 1 | 2;
  pop: number;
  cells: number;
  peak: number;
  how: string;
  /** Standing still since this year, and why. See still.ts. */ still?: number;
  why?: 'alone' | 'creed' | 'comfort' | 'metal';
  kept?: number;
  woke?: number;
  /** Which kind of people they are, in nature.folk. Absent means the first. */ kind?: number;
  scr?: import('./letters').Script;
  /** Half an idea, when luck is off. */ idea?: number;
  /** How many world firsts lately, and when that was counted. See weary. */ spark?: number;
  sparkY?: number;
  /** World firsts, ever. */ made?: number;
  /** The figures it sees in the stars and what it knows of them. See figures.ts. */ stars?: import('./figures').Lore;
  /** The calendar it keeps, in w.heavens.cals. */ cal?: number;
  /** Ways of keeping food, and since when. See food/keeping.ts. */ keeps?: Record<string, number>;
  /** What part of the usual rot is left after all that. */ spoils?: number;
  /** Plants and mixtures it knows how to use, what it gains from them, and what it does against sickness. */
  herbs?: Record<string, number>;
  brew?: Partial<Record<import('./herbs/parts').Boon, number>>;
  cares?: Record<string, number>;
  /** Cures it has found to be none, and when. */ unlearnt?: Record<string, number>;
  /** Metals it can make, and what it makes of them. See metals/. */ metal?: import('./metals').Smithy;
  /** What it has found out about how magic works. See magic/force.ts. */ force?: import('./magic/force').Fact[];
  /** How well it has each craft, and how it brings up the young. See learning/. */ crafts?: Partial<
    Record<import('./learning/crafts').CraftKey, number>
  >;
  teaches?: number;
  /** The school its painters follow, in w.canon. */ school?: number;
  /** The style it builds in, in w.styles. */ style?: number;
}
export interface Religion {
  id: number;
  name: string;
  parents: number[];
  born: number;
  died: number;
  founder: string;
  holy: number;
  color: number;
  folk: boolean;
  god: string;
  kind: string;
  zeal: number;
  toler: number;
  milit: number;
  hier: number;
  tenets: string[];
  /** Which faith of the Earth it is, or is a branch of. See real/faiths.ts. */ real?: string;
  /** How much it seeks converts, 1 when nothing is given. */ outreach?: number;
  /** Its rules by key, and what keeping them does. See teachings.ts. */ teach?: string[];
  works?: import('./teachings').Works;
  pop: number;
  cells: number;
  peak: number;
  how: string;
  cul: number;
  /** The plant it prays with. */ sacred?: { key: string; y: number };
}
export interface Ruler {
  name: string;
  fem: boolean;
  born: number;
  from: number;
  dyn: number;
  cul: number;
  mart: number;
  stew: number;
  dipl: number;
  piety: number;
  amb: number;
  kids: number;
  won: number;
  lost: number;
  mad: boolean;
  blessed: boolean;
  /** See vices.ts. Empty when there is none, absent until it is known. */ vice?: import('./vices').Vice | '';
  virtue?: import('./vices').Virtue | '';
  great: boolean;
  at: number;
  /** Years that a god has taken off the body. The birthday stays what it was. */ youth?: number;
  /** Set when the ruler is not a person at all: a beast of nature.beasts. */ beast?: number;
  /** Set when it is a machine that thinks: which, in w.machines. */ mind?: number;
  deeds: string[];
  /** This is their second try, see goingback.ts: when and how the first one ended. */ again?: {
    to: number;
    how: string;
  };
  /** What runs in the family has been looked into. See bloodline/. */ bred?: boolean;
}
export interface Reign {
  name: string;
  ep: string;
  from: number;
  to: number;
  dyn: number;
  how: string;
  /** What the ruler was called, and under what kind of rule. */ title: string;
  gov: Gov;
  fem: boolean;
  born: number;
  /** War, rule, charm, faith and ambition, each 0 to 1. */ tr: number[];
  won: number;
  lost: number;
  mad: boolean;
  blessed: boolean;
  vice?: import('./vices').Vice | '';
  virtue?: import('./vices').Virtue | '';
  deeds: string[];
  /** How far knowledge had come by the end. */ era: number;
  crown?: boolean;
}
export interface Dynasty {
  id: number;
  name: string;
  cul: number;
  from: number;
  to: number;
  pol: number;
}
export interface Rel {
  op: number;
  gr: number;
  truce: number;
  ally: boolean;
  tie: boolean;
  border: number;
  /** Times the other has raided it. */ raids?: number;
  /** What this realm has not forgiven the other, newest last. See nobles.ts. */ past?: import('./nobles').Grief[];
}
export type Gov =
  | 'tribe'
  | 'city-state'
  | 'chiefdom'
  | 'kingdom'
  | 'empire'
  | 'republic'
  | 'theocracy'
  | 'horde'
  | 'nation'
  | 'union';
export interface Polity {
  id: number;
  stem: string;
  name: string;
  adj: string;
  color: number;
  cul: number;
  rel: number;
  cap: number;
  born: number;
  died: number;
  gov: Gov;
  ruler: Ruler;
  dyn: number;
  gold: number;
  legit: number;
  over: number;
  bond: '' | 'vassal' | 'union';
  bondY: number;
  k0: number;
  k1: number;
  goods: number;
  cells: number;
  pop: number;
  man: number;
  mil: number;
  asab: number;
  reach: number;
  income: number;
  trade: number;
  unrest: number;
  exhaust: number;
  rot: number;
  peak: number;
  peakY: number;
  relto: Map<number, Rel>;
  reigns: Reign[];
  parent: number;
  how: string;
  end: string;
  elect: number;
  wars: number;
  capY: number;
  ncul: number;
  warsWon: number;
  drift: number;
  /** Mercenaries are paid until this year. */ hired?: number;
  /** How it is ruled, movements it has heard of with how strongly, its book of laws, and a new start in lawmaking. See rule.ts, ideas.ts, statutes.ts. */ rule?: import('./rule').Rule;
  stir?: [number, number][];
  law?: number;
  newLaw?: number;
  /** The year its fields failed. */ feared?: number;
  /** Its banner, once it has needed one. See banners.ts. */ flag?: import('./banners').Banner;
  /** The regions of a large realm, each with a mind of its own. See regions.ts. */ regions?: import('./regions').Region[];
  /** A decree that everyone be the same. See unity.ts. */ one?: import('./unity').Decree;
  /** How it knows to fight. See tactics.ts. */ ways?: import('./tactics').Known[];
  /** Cities it keeps in orbit. */ sky?: number;
  dust?: number;
  golden?: number;
  /** What it is called, by whom and why. See names.ts. */ names?: import('./names').RealmNames;
  /** What it lacks most, and who has it. See food/scramble.ts. */ craves?: {
    good: number;
    from: number;
    thirst: number;
  };
  /** What it burns, and how much of its fire is out. See energy/power.ts. */ hearth?: import('./energy/power').Hearth;
  dim?: number;
  /** Where it stands between gods and engines. See divine/engines.ts. */ footing?: import('./divine/engines').Footing;
  /** Rubbish and gas that its furnaces can burn. See waste/ways.ts. */ refuse?: number;
  /** Its money and its dues. See economy/. */ econ?: import('./economy/types').RealmEconomy;
  /** What its people cannot leave alone. See herbs/habits.ts. */ habit?: import('./herbs/habits').Habit;
}
export interface City {
  id: number;
  name: string;
  gloss: string;
  past: { name: string; y: number }[];
  cell: number;
  founded: number;
  by: number;
  pop: number;
  peak: number;
  trade: number;
  /** Thousands who live on bread from elsewhere. See food/hauling.ts. */ fed?: number;
  wonders: Wonder[];
  known: { name: string; what: string; y: number }[];
  dead: number;
  lang: number;
  /** All it ever knew, whose it was, the town it stands on, and when it was last dug. See ruins.ts. */ k0?: number;
  k1?: number;
  cul?: number;
  rel?: number;
  over?: number;
  dug?: number;
  /** How far apart rich and poor live in it, and who has banded together. See classes/. */ gap?: number;
  band?: import('./classes').Band;
  /** How it grew: year, size, tools, and whether it could wall itself. */ rings?: [
    number,
    number,
    number,
    number,
  ][];
  /** In the sky, under the ground, or somewhere else a city should not be. See heights.ts. */ high?: import('./heights').High;
  /** What it leaves behind, and what it does with that. See waste/. */ waste?: import('./waste').TownWaste;
  /** What it can get, what it has built and what goes wrong in it. See town/. */ civic?: import('./town').Civic;
  /** What its houses are made of and in which style, now and before. See building/. */ built?: import('./building').Built;
  /** Times it burned by itself. */ fires?: number;
  /** It lies under the sea. See drowned.ts. */ sunk?: import('./drowned').Drowned;
  /** What was done to it: [year, share destroyed, how]. */ scars?: [number, number, string][];
  /** What it built against calamities, and when. See calamity/index.ts. */ guards?: Record<string, number>;
  /** What changed for it, year by year. See annals.ts. */ annals?: import('./annals').Annals;
  /** How things stood when it emptied. See annals.ts. */ last?: import('./annals').LastYear;
}
export interface Colony {
  name: string;
  cell: number;
  by: number;
  pol: number;
  y: number;
  founder: string;
  done: number;
}
export interface War {
  id: number;
  name: string;
  a: number[];
  d: number[];
  from: number;
  to: number;
  cause: string;
  exA: number;
  exD: number;
  takenA: number;
  takenD: number;
  result: string;
  dead: number;
  holy: boolean;
  /** What it was fought over, if it was a thing. */ good?: string;
  /** For how many years no land has changed hands. */ idle?: number;
  /** The last year its soldiers were said to starve. */ hungry?: number;
  /** What was foretold before it began. See divine/omens.ts. */ omen?: {
    k: number;
    by: string;
    rel: number;
  };
}
/** A paved road. It is made by trade and outlives it: `used` is the last year anyone kept it up. */
export interface Road {
  a: number;
  b: number;
  path: number[];
  born: number;
  used: number;
}
export interface Route {
  a: number;
  b: number;
  path: number[];
  born: number;
  sea: boolean;
  v: number;
  /** Which part of its steps goes by river or canal. */ afloat?: number;
  /** Which part of a year's trade it loses to fords, mud and snow. See rivers/index.ts. */ slow?: number;
}
/** `s` holds inline references such as [[p12|Kingdom of Vel]]. */
export interface Ev {
  y: number;
  k: EvKind;
  i: number;
  s: string;
  c: number;
  /** What decided it, for the large ones. See reasons/. */ why?: import('./reasons').Why;
}
export type EvKind =
  'state' | 'war' | 'ruler' | 'faith' | 'culture' | 'tech' | 'city' | 'nature' | 'trade' | 'god' | 'era';

export interface World {
  cfg: MapConfig;
  rng: number;
  year: number;
  m: StaticMap;
  pop: Float32Array;
  cap: Float32Array;
  own: Uint16Array;
  occ: Uint16Array;
  core: Uint16Array;
  coreT: Uint16Array;
  cul: Uint16Array;
  cul2: Uint16Array;
  mix: Float32Array;
  rel: Uint16Array;
  rel2: Uint16Array;
  rmix: Float32Array;
  k0: Uint32Array;
  k1: Uint32Array;
  food: Float32Array;
  asab: Float32Array;
  unrest: Float32Array;
  ctl: Float32Array;
  dist: Float32Array;
  dev: Float32Array;
  dx: Float32Array;
  dy: Float32Array;
  boon: Float32Array;
  plag: Float32Array;
  immu: Float32Array;
  city: Uint16Array;
  ruin: Uint8Array;
  /** How worn the soil is. See soil.ts. */ soil?: Float32Array;
  /** What can be dug, caught or picked in each province now. Starts as the map has it. */ res: Uint8Array;
  /** What was found and what ran out. See seams.ts. */ seams?: import('./seams').Seams;
  traffic: Float32Array;
  langs: Lang[];
  cultures: Culture[];
  religions: Religion[];
  pol: Polity[];
  dyn: Dynasty[];
  cities: City[];
  wars: War[];
  routes: Route[];
  /** Alloys, first smiths and what fell from the sky. See metals/. */ metals?: import('./metals').Metals;
  /** Families that carry something. See bloodline/. */ bloods?: import('./bloodline').Line[];
  /** People who ran, and where they live now. See flight/. */ flight?: import('./flight').Flight;
  /** Soldiers for hire. See companies/. */ companies?: import('./companies').Companies;
  /** Who stood before a court, and what came out later. See trials/. */ trials?: import('./trials').Trials;
  /** Strikes and those who were in them. See classes/. */ classes?: import('./classes').Classes;
  /** People who went to see what is there. See journeys/. */ journeys?: import('./journeys').Journeys;
  /** Houses of trade. See traders/. */ traders?: import('./traders').Traders;
  /** The days that peoples keep. See feasts/. */ feasts?: import('./feasts').Feasts;
  /** The largest and the longest so far. See records.ts. */ records?: import('./records').Records;
  /** Games, and the meetings where realms play them. See games/. */ play?: import('./games').Play;
  /** Things with a name and a past. See relics/. */ relics?: import('./relics').Hoard;
  /** Masters, pupils and what was lost with them. See learning/. */ learning?: import('./learning').Learning;
  /** Schools of art and what they made. See art/. */ canon?: import('./art').Canon;
  /** Every way of building there ever was. See building/. */ styles?: import('./building').Style[];
  roads?: Road[];
  alive: number[];
  active: number[];
  firsts: Record<string, number>;
  /** Who has made the latest unbroken run of world firsts. */ torch?: { c: number; n: number; y: number };
  warm: number;
  seaLv: number;
  era: { name: string; from: number; kind: string; past?: string[] };
  /** Heads weighed by what each kind eats, in worlds with races. */ minds?: number;
  stats: { pop: number; techs: number; wars: number; dead: number; big: number; states: number };
  // Later systems add one optional field each, on a line of its own, and create it when first needed.
  /** Ideas about how to be ruled. See ideas.ts. */ ideas?: import('./ideas').Idea[];
  /** Books of law, and which one runs in each province. See statutes.ts. */ codes?: (
    import('./statutes').Code | null
  )[];
  law?: Uint16Array;
  /** One per realm of any size. */ courts?: import('./court').Court[];
  blocs?: import('./blocs').Bloc[];
  spies?: import('./spies').Spies;
  /** The worst that happened. See calamity/log.ts. */ woes?: import('./calamity/log').Woes;
  /** Poems and plays that everybody knows. See works.ts. */ works?: import('./works').Work[];
  /** What peoples think of the great questions. */ thought?: import('./thought/questions').Thought;
  /** The heads of faiths, by faith. */ sees?: import('./clergy').See[];
  out: Ev[];
  battles: number[];
  /** This year's fights: attacker, defender, place. */ clash: number[];
  /** What the teller of the history has in mind. See tellers.ts. */ telling?: import('./tellers').Told;
  /** The game mode whose bends are in force. Absent in every world that is only watched. See bends.ts. */ bend?: import('./bends').BendKey;
  /** Laws that were changed. Absent means all are as usual. See rules/. */ rules?: Record<string, number>;
  /** Somebody asked to be allowed everything in a game. */ cheats?: boolean;
  /** Player-set strength of each law, 1 is natural. See laws.ts. */ laws: number[];
  colonies: Colony[];
  /** War reasons used lately, so they are not repeated. */ said: string[];
  /** How often each telling was heard lately, and when last. See core.ts. */ told?: Record<
    string,
    [n: number, y: number]
  >;
  toldY?: number;
  late: Late;
  /** What fell on places, for the stories told later. See tales.ts. */ tales?: import('./tales').Tale[];
  pan?: Pan;
  /** Poison in the ground, 0 to 1 by province, and doors in it. See after/. */ taint?: Float32Array;
  shelters?: import('./after/shelters').Shelter[];
  /** What people are born with. See blood/. */ blood?: import('./blood').Blood;
  /** Machines that think. See machines/. */ machines?: import('./machines').Mind[];
  /** Kinds of magic and who can do them. See magic/. */ magic?: import('./magic').Magic;
  /** Everybody who has died, and where they are now. See souls/. */ souls?: import('./souls').Souls;
  /** What has woken up, see spirits/. `seen` are the cults it has looked at. */
  spirits?: { id: number; all: import('./spirits').Spirit[]; seen: number[] };
  /** Everybody who ever made a living outside the law, by number. See outlaws/. */ gangs?: import('./outlaws').Gang[];
  /** The families behind the crowns, by realm. See family/. */ families?: Record<
    number,
    import('./family').Family
  >;
  /** Places spoiled by magic, see accidents/marks.ts. */ marks?: import('./accidents/marks').Mark[];
  /** How careful each people is with each kind of danger, 0 to 1. */ care?: Record<
    number,
    Record<string, number>
  >;
  /** What gods have shown to people and nobody has used yet. See visions.ts. */ visions?: import('./visions').Vision[];
  /** Ground that was raised or sunk by hand. See dig.ts. */ dug?: import('./dig').Push[];
  /** How much of that the land has already come to rest on. */ laid?: import('./dig').Push[];
  /** Rivers that have left their beds, oldest first. See rivers/. */ courses?: import('./terrain').Course[];
  /** How far the bed of each river stands above the land beside it. See rivers/silt.ts. */ bed?: Float32Array;
  /** Floods and their dead by the spring of each river. */ toll?: Record<
    number,
    [floods: number, dead: number]
  >;
  /** By province. See rivers/bridges.ts. */ bridges?: Record<number, import('./rivers/bridges').Bridge>;
  canals?: import('./rivers/canals').Canal[];
  /** Towns where loads change boats, and since when. See rivers/ports.ts. */ ports?: Record<number, number>;
  /** People the player follows. See lives/. */ lives?: import('./lives').Life[];
  /** How each army is fed this year. See food/lines.ts. */ lines?: import('./food/lines').Line[];
  /** Plants, grazers and hunters, and what people burn. See energy/. */ web?: import('./energy/web').Web;
  energy?: import('./energy/power').Energy;
  /** Dirty water, heaps and who sends what to whom. See waste/. */ waste?: import('./waste').Waste;
  /** Bands, forts and towns that have grown together. See bands.ts, forts.ts, sprawl.ts. */ bands?: import('./bands').Band[];
  bandId?: number;
  forts?: import('./forts').Fort[];
  fortId?: number;
  megas?: import('./sprawl').Mega[];
  megaId?: number;
  /** What people pray to that is not a god, or not yet. See divine/. */ divine?: import('./divine').Divine;
  /** What the laws of a world of fiction keep. See fiction/. */ fiction?: import('./fiction/settle').FictionState;
  lairs?: Lair[];
  /** Cities in the sky, under the ground and so on, by id. See heights.ts. */ heights?: number[];
  /** The tongue trade is written in. See names.ts. */ tongue?: import('./names').TradeTongue;
  /** Prices, markets and moneys. See economy/. */ econ?: import('./economy/types').Economy;
  /** Calendars, observatories and what was seen in the sky. */ heavens?: import('./heavens').Watch;
  /** How the thinking kinds stand to each other. See peoples.ts. */ kinds?: import('./peoples').Kinds;
  /** Plants in use, mixtures and bans. See herbs/. */ herbs?: import('./herbs').Herbs;
  /** Sicknesses, and who found out about them. See ills/. */ ills?: import('./ills').Ills;
}
