import { remember, tell } from './tellers';
import { index, tints } from './core';
import {
  belief,
  census,
  climate,
  custom,
  decayKnowledge,
  disease,
  ethnogenesis,
  fading,
  knowledge,
  people,
} from './land';
import { isReal } from './real';
import { lives } from './lives';
import { poison } from './after/poison';
import { shelters } from './after/shelters';
import { machines } from './machines';
import { blood } from './blood';
import { magic } from './magic';
import { bands } from './bands';
import { banners } from './banners';
import { forts } from './forts';
import { raids } from './raids';
import { sprawl } from './sprawl';
import { tactics } from './tactics';
import { unity } from './unity';
import { civics } from './town';
import { commerce, realms, stateBirth, towns } from './realm';
import { campaigns, diplomacy } from './war';
import { yearEnd } from './yearend';
import { pantheon } from './pantheon';
import { divine } from './divine';
import { wonders } from './wonders';
import { leagues } from './politics';
import { rule } from './rule';
import { statutes } from './statutes';
import { late } from './late';
import { marvels } from './marvels';
import { still } from './still';
import { eras } from './eras';
import { beasts } from './beasts';
import { peoples } from './peoples';
import { letters } from './letters';
import { soil } from './soil';
import { accidents } from './accidents';
import { visions } from './visions';
import { ruins } from './ruins';
import { seams } from './seams';
import { names } from './names';
import { heights } from './heights';
import { calamities } from './calamity';
import { skies } from './skies';
import { heavens } from './heavens';
import { annals } from './annals';
import { dress } from './nature';
import { settleGround } from './dig';
import { herbs } from './herbs';
import { ills } from './ills';
import { hauling } from './food/hauling';
import { keeping } from './food/keeping';
import { scramble } from './food/scramble';
import { web } from './energy/web';
import { power } from './energy/power';
import { waste } from './waste';
import { metals } from './metals';
import { art } from './art';
import { bloodlines } from './bloodline';
import { learning } from './learning';
import { relics } from './relics';
import { feasts } from './feasts';
import { drowned } from './drowned';
import { flight } from './flight';
import { traders } from './traders';
import { journeys } from './journeys';
import { classes } from './classes';
import { trials } from './trials';
import { freeCompanies } from './companies';
import { games } from './games';
import { records } from './records';
import { building } from './building';
import { economy } from './economy';
import { bridges, passage, rivers, waterways } from './rivers';
import { intrigue } from './intrigue';
import { souls } from './souls';
import { secondTries } from './goingback';
import { wakeful } from './spirits';
import { outlaws } from './outlaws';
import { families } from './family';
import { vices } from './vices';
import { thought } from './thought';
import { regions } from './regions';
import { under } from './rules';
import { paths } from './fiction/paths';
import { shadow, westward } from './fiction/shadow';
import { stream } from './fiction/stream';
import type { RuleKey } from './rules/list';
import type { World } from './types';
/** What only happens in worlds that are made up. Real peoples are not given skies, bloodlines or gods that walk about. */
const MADE_UP = new Set<RuleKey>([
  'bloodlines',
  'learning',
  'art',
  'heavens',
  'blood',
  'divine',
  'relics',
  'games',
  'feasts',
  'flight',
  'drowned',
  'traders',
  'journeys',
  'classes',
  'trials',
  'companies',
  'family',
  'souls',
  'spirits',
]);
type Part = ((w: World) => void) | [RuleKey, (w: World) => void];
/** A year, in order: weather, then hunger, then talk, then power. A part with a name is a law of the table in rules/list.ts. */
const YEAR: Part[] = [
  climate,
  ['skies', skies],
  ['calamities', calamities],
  ['accidents', accidents],
  ['soil', soil],
  ['web', web],
  ['energy', power],
  ['poison', poison],
  ['people', people],
  ['hauling', hauling],
  ['keeping', keeping],
  ['herbs', herbs],
  ['ills', ills],
  ['disease', disease],
  ['knowledge', knowledge],
  ['decayKnowledge', decayKnowledge],
  visions,
  ['still', still],
  ['custom', custom],
  census,
  ['letters', letters],
  ['ruins', ruins],
  annals,
  ['ethnogenesis', ethnogenesis],
  ['belief', belief],
  fading,
  index,
  realms,
  ['bands', bands],
  ['stateBirth', stateBirth],
  index,
  ['machines', machines],
  index,
  ['diplomacy', diplomacy],
  ['leagues', leagues],
  ['rule', rule],
  ['statutes', statutes],
  index,
  ['intrigue', intrigue],
  ['souls', souls],
  ['spirits', wakeful],
  secondTries,
  ['outlaws', outlaws],
  ['family', families],
  ['vices', vices],
  index,
  ['unity', unity],
  index,
  ['regions', regions],
  index,
  ['scramble', scramble],
  campaigns,
  ['raids', raids],
  ['companies', freeCompanies],
  ['tactics', tactics],
  ['forts', forts],
  index,
  towns,
  ['civics', civics],
  ['flight', flight],
  ['drowned', drowned],
  ['waste', waste],
  ['learning', learning],
  ['metals', metals],
  ['building', building],
  ['art', art],
  ['relics', relics],
  ['games', games],
  ['feasts', feasts],
  ['sprawl', sprawl],
  ['banners', banners],
  ['seams', seams],
  ['rivers', rivers],
  passage,
  ['commerce', commerce],
  ['bridges', bridges],
  ['waterways', waterways],
  ['economy', economy],
  ['traders', traders],
  ['journeys', journeys],
  ['classes', classes],
  ['trials', trials],
  ['marvels', marvels],
  ['wonders', wonders],
  index,
  ['records', records],
  ['late', late],
  ['shelters', shelters],
  ['beasts', beasts],
  ['bloodlines', bloodlines],
  ['heights', heights],
  ['heavens', heavens],
  ['thought', thought],
  ['magic', magic],
  ['blood', blood],
  ['peoples', peoples],
  index,
  tints,
  names,
  eras,
  ['divine', divine],
  ['shadow', shadow],
  ['westward', westward],
  ['paths', paths],
  ['stream', stream],
  pantheon,
  lives,
];
/** Lets one year pass. */
export function step(w: World) {
  settleGround(w);
  dress(w.cfg, w.m);
  w.year++;
  for (const id of w.alive) w.pol[id].trade *= 0.75;
  tell(w);
  const real = isReal(w);
  for (const part of YEAR) {
    if (typeof part === 'function') part(w);
    else if (!real || !MADE_UP.has(part[0])) under(w, part[0], part[1]);
  }
  yearEnd(w);
  remember(w);
}
