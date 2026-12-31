// Questions the panels can ask the simulation, beyond the built-in ones in sim.worker.ts. Each system adds one line.
// The interface asks with E.ask<T>('name', ref). An answer is read off the world and must never change it.
import { waysAt } from './crossings';
import { waterMap, waterPage, watersBy } from './waters';
import { tongueOf } from './tongue';
import { cityHeight } from './heights';
import { skyCourt, skyD, skyPeoples } from './sky';
import type { Ev, World } from '../sim/types';
import { cityNames, peopleNames, realmNames } from './names';
import { mythFor } from './myth/tell';
import { duesOf, market, moneyMap, moneyPage, moneys } from './moneybook';
import { bookOf, lawHere, ruleOf, versus } from './lawbook';
import { cityNow } from './citylife';
import { townWaste, wastePage } from './waste';
import { clash, footing } from './footing';
import { townStory } from './townstory';
import { goodsMap } from './riches';
import { beastPage } from './bestiary';
import { host, peaks, route } from './movers';
import { teachingsOf } from './teachings';
import { guardsOf, woesPage } from './woes';
import { thoughtPage } from './thought';
import { court, friends, see, temple, web } from './intrigue';
import { kindred } from './kindred';
import { waysOf } from './ways';
import { mindsAt, mindsIn, mindsOf } from './wits';
import { birthOf } from './birth';
import { artsOf, knownArts, magicPage } from './arts';
import { armyOf, civicOf } from './civic';
import { sacred } from './sacred';
import { energyPage, hearthOf, larderOf, webAt } from './energy';
import { growsAt, habitOf, medicine, plantPage, sacredOf } from './herbs';
import { buildingBook, peopleBuild, townBuild } from './building';
import { relicBook, relicPage, relicsIn } from './relics';
import { cityArt, gallery, peopleArt, piecePage, rulerArt } from './art';
import { notable } from './lives';
import { realmRegions } from './regions';
import { linePage, realmBlood } from './bloodline';
import { craftsOf, learningBook, masterPage, townHands } from './learning';
import { metalBook, smithy } from './metals';
import { dramas } from './dramas';
import { callingsAt, lifeOf, livesOf } from './lives';
import { believed } from './believed';
import { counsel } from './counsel';
import { feastsHere } from './feasts';
import { allWars, realmWars, warPage } from './war';
import { casePage, casesPage, realmCases, townCases } from './trials';
import { journeyPage, journeysPage, townJourneys, worldKnown } from './journeys';
import { classesPage, realmClasses, townClasses } from './classes';
import { hearsayOf } from './hearsay';
import { tidingsOf } from './tidings';
import { realmDebts, townHouses, tradersPage } from './traders';
import { realmCompanies } from './companies';
import { abroad, townFlight } from './flight';
import { gamePage, gamesHere, gamesPage, meetsIn } from './games';
import { heavenPage, seatsPage, tablePage } from './heaven';
import { waitingPage } from './waiting';
import { voices } from './voices';
import { gangPage, shadows, streets, underworld } from './outlaws';
import { bible } from './bible';
import { digOf } from './dig';
import { gazette } from './gazette';
import { neighbours, pairOf } from './pair';
import { fictionPage } from './fiction';
import { deadBook, hostPage, returnedOf, spiritPage } from './afterlife';
import { familyPage, marriageOf } from './family';
/** Asked about a world, about one thing in it, and with the chronicle so far for those who need it. */
export type Answer = (w: World, ref: number, evs: Ev[]) => unknown;
export const ANSWERS: Record<string, Answer> = {
  waters: waterMap,
  watersBy,
  gettingHere: waysAt,
  water: waterPage,
  fiction: fictionPage,
  pair: pairOf,
  tongue: tongueOf,
  bible,
  dig: digOf,
  gazette,
  neighbours,
  gang: gangPage,
  dead: deadBook,
  spirit: spiritPage,
  madeOf: hostPage,
  returned: returnedOf,
  voices,
  underworld,
  streets,
  shadows,
  family: familyPage,
  marriage: marriageOf,
  realmNames,
  cityHeight,
  cityNames,
  peopleNames,
  rule: ruleOf,
  laws: bookOf,
  lawsVersus: versus,
  lawHere,
  moneyPage,
  moneys,
  market,
  dues: duesOf,
  moneyMap,
  goodsMap,
  myth: mythFor,
  sky: skyD,
  skyPeoples,
  skyCourt,
  citynow: cityNow,
  townStory,
  footing,
  clash: w => clash(w),
  townWaste,
  waste: wastePage,
  route,
  host,
  peaks,
  beast: beastPage,
  court,
  friends,
  temple,
  see,
  web,
  thought: thoughtPage,
  woes: woesPage,
  energy: energyPage,
  building: buildingBook,
  peopleBuild,
  townBuild,
  metals: metalBook,
  linePage,
  realmBlood,
  realmRegions,
  notable: w => notable(w),
  learningBook,
  masterPage,
  craftsOf,
  townHands,
  gallery,
  piecePage,
  relicPage,
  relicBook,
  relicsIn,
  cityArt,
  peopleArt,
  rulerArt,
  smithy,
  plantPage,
  growsAt,
  medicine,
  habit: habitOf,
  sacredPlant: sacredOf,
  lifeHere: webAt,
  larder: larderOf,
  hearth: hearthOf,
  guards: guardsOf,
  teachings: teachingsOf,
  ways: waysOf,
  kindred,
  heaven: heavenPage,
  authorities: tablePage,
  gamePage,
  gamesHere,
  feastsHere,
  townFlight,
  realmCompanies,
  tradersPage,
  hearsayOf,
  tidings: tidingsOf,
  classesPage,
  realmClasses,
  townClasses,
  casePage,
  casesPage,
  realmCases,
  townCases,
  journeyPage,
  journeysPage,
  worldKnown,
  townJourneys,
  townHouses,
  realmDebts,
  warPage,
  realmWars,
  allWars,
  abroad,
  gamesPage,
  meetsIn,
  seats: seatsPage,
  waiting: waitingPage,
  counsel,
  sacred,
  civic: civicOf,
  arts: artsOf,
  birth: birthOf,
  minds: mindsOf,
  mindsAt,
  mindsIn,
  artsOf: knownArts,
  magicPage,
  army: armyOf,
  believed,
  life: lifeOf,
  lives: livesOf,
  dramas: w => dramas(w),
  callings: callingsAt,
};

/**
 * Pages that make things up about a people or a faith: tales, holy days, dress, dishes and the like. They are fine for
 * peoples that never were. On the Earth with real names they stay shut, because real people would be meant.
 */
export const INVENTED = new Set([
  'myth',
  'sky',
  'skyPeoples',
  'skyCourt',
  'temple',
  'see',
  'teachings',
  'sacred',
  'birth',
  'believed',
  'ways',
  'peopleNames',
  'cityNames',
  'heaven',
  'seats',
  'waiting',
]);
