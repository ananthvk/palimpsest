// Extra sections for the inspector and the encyclopedia. Each system keeps its own file and adds one line here.
import { LAWS_ON } from '../sim/words/groups';
import { PAGE } from '../words/pages';
import { RULES } from '../sim/rules/list';
import { PlaceWaters, TownWaters, WaterPage } from './Waters';
import type { ComponentType } from 'react';
import { RealmWars, WarPage, WarsPage } from './Wars';
import { CasePage, CasesPage, RealmCases, TownCases } from './Trials';
import { JourneyPage, JourneysPage, PeopleKnow, TownJourneys } from './Journeys';
import { ClassesPage, RealmClasses, TownClasses } from './Classes';
import { PeopleSay } from './Hearsay';
import { TownHears } from './Tidings';
import { RealmDebts, TownHouses, TradersPage } from './Traders';
import { RealmCompanies } from './Companies';
import { PeopleAbroad, TownFlight } from './Flight';
import { PeopleFeasts } from './Feasts';
import { PeopleSpeak } from './Speak';
import { useEffect, useState } from 'react';
import { CityNames, PeopleNames, RealmNames } from './Names';
import { CityMinds, MachinesPage, RealmMinds } from './Machines';
import { EnergyPage, HearthPart, Larder, LifeHere } from './Energy';
import { GrowsHere, HabitPart, MedicinePage, PlantPage, SacredPlant } from './Herbs';
import { BuildingPage, PeopleBuild, TownBuild } from './Building';
import { ArtPage, CityArt, PeopleArt, PiecePage } from './Art';
import { RealmRelics, RelicPage, RelicsPage, TownRelics } from './Relics';
import { LearningPage, MasterPage, PeopleLearn, TownHands } from './Learning';
import { Gazette } from './Gazette';
import { GamePage, GamesTab, PeoplePlay, TownMeets } from './Games';
import { Overheard } from './Voices';
import { GangPage, OutlawsPage, RealmShadows, TownStreets } from './Outlaws';
import { DeadPage, RealmHost, SpiritPage } from './Afterlife';
import { PeopleMarry, RealmFamily } from './Family';
import { RealmRegions } from './Regions';
import { LinePage, RealmBlood } from './Bloodline';
import { MetalPage, SmithyPart } from './Metals';
import { DramaPage } from './Dramas';
import { LifePage, LiveHere } from './Lives';
import { Birth } from './Birth';
import { ArtOfMagicPage, MagicPage, PeopleMagic, RealmMagic } from './Magic';
import { Beside, PairPage } from './Pair';
import { FictionPage } from './Fiction';
import { TownWaste, WastePage } from './Waste';
import { RealmFooting } from './Footing';
import { E, useEngine, type Sel } from './engine';
import { ClimateHere, OldGround } from './Climate';
import { LawHere, Laws } from './Laws';
import { BeastPage } from './BeastPage';
import { EventPage } from './Event';
import { RulerPage } from './RulerPage';
import { Rule } from './Rule';
import { Cabinet, Dues, Market } from './Money';
import { Scripts } from './Scripts';
import { CourtSky, PeopleSky, SkyTab } from './Sky';
import { CourtPart, FriendsPart, SeePart, TemplePart } from './Court';
import { CityGuards, Woes } from './Woes';
import { Questions } from './Questions';
import { RealmDress, Ways } from './Ways';
import { Believed, Sacred } from './Sacred';
import { Army, CityLife } from './Civic';
import { Gods } from './Heaven';
import { StarsPage } from './Stars';
import { Alliances } from './Alliances';

/** Asks the simulation, and again as years pass. Pair it with a line in game/answers.ts. */
export function useAnswer<T>(kind: string, ref: number, every = 1): T | null {
  const e = useEngine();
  const [d, setD] = useState<{ k: string; v: T | null }>({ k: '', v: null });
  const then = e.then;
  const k = `${kind}${ref}${then === null ? '' : `@${then}`}`;
  // While years rush by, a page asks less often. Every question costs the simulation time.
  const y = Math.floor((e.f?.year ?? 0) / Math.max(every, e.speed > 20 ? 25 : e.speed > 6 ? 5 : 1));
  useEffect(() => {
    let live = true;
    void E.ask<T>(kind, ref).then(v => {
      if (live) setD({ k, v });
    });
    return () => {
      live = false;
    };
  }, [k, y, E.deeds]);
  return d.k === k ? d.v : null;
}
type Section = ComponentType<{ id: number }>;
/** Sections shown on each kind of page, by topic and in this order, before the history at the end. */
export const SECTIONS: Partial<Record<Sel['kind'], [topic: string, sections: Section[]][]>> = {
  polity: [
    ['Rule', [Rule, Laws, RealmCases, RealmFamily, CourtPart, RealmRegions, RealmShadows]],
    ['War and neighbours', [RealmWars, Army, RealmHost, RealmCompanies, FriendsPart]],
    ['Money and bread', [Dues, RealmClasses, RealmDebts, HearthPart]],
    [
      'Belief and marvels',
      [TemplePart, Believed, RealmFooting, RealmMagic, RealmMinds, RealmBlood, RealmRelics],
    ],
    ['Names and manners', [RealmNames, RealmDress, HabitPart, CourtSky]],
  ],
  culture: [
    ['Daily life', [Beside, Ways, PeopleMarry, PeopleFeasts, PeoplePlay]],
    ['Skills and arts', [PeopleLearn, PeopleBuild, SmithyPart, PeopleArt, PeopleMagic]],
    ['Words and stories', [PeopleSpeak, Birth, PeopleNames, PeopleSky]],
    ['The wider world', [PeopleKnow, PeopleSay, PeopleAbroad]],
  ],
  religion: [['What they hold', [Sacred, SacredPlant, SeePart]]],
  city: [
    ['People', [LiveHere, Overheard, CityLife, TownMeets, TownCases, TownFlight, TownJourneys, TownStreets]],
    ['Today', [Gazette, TownHears, CityGuards, TownWaste, CityMinds]],
    [LAWS_ON.work, [TownClasses, Market, Larder, TownHouses, TownHands]],
    ['Built and kept', [TownWaters, TownBuild, CityArt, TownRelics, CityNames]],
  ],
  cell: [['This place', [PlaceWaters, GrowsHere, LifeHere, ClimateHere, OldGround, LawHere]]],
};
/** Pages of their own for kinds of thing that the inspector does not know by heart. */
export const PAGES: Partial<Record<Sel['kind'], ComponentType<{ s: Sel }>>> = {
  event: EventPage,
  ruler: RulerPage,
  beast: BeastPage,
  life: LifePage,
  drama: DramaPage,
  plant: PlantPage,
  piece: PiecePage,
  relic: RelicPage,
  game: GamePage,
  gang: GangPage,
  spirit: SpiritPage,
  art: ArtOfMagicPage,
  master: MasterPage,
  line: LinePage,
  stars: StarsPage,
  pair: PairPage,
  war: WarPage,
  journey: JourneyPage,
  case: CasePage,
  water: WaterPage,
};
export function More({ s }: { s: Sel }) {
  return (
    <>
      {SECTIONS[s.kind]?.map(([topic, all]) => (
        <div key={topic} className="topic" data-topic={topic}>
          <h4>{topic}</h4>
          {all.map((C, i) => (
            <C key={`${i}${s.id}`} id={s.id} />
          ))}
        </div>
      ))}
    </>
  );
}
/** Pages of tales, skies and letters that the game makes up. On the Earth with real names they would be untrue. */
const madeUp = () => !E.save?.cfg.real;
/** Extra tabs of the encyclopedia. `when` hides a tab that has nothing to show yet. */
export const TABS: {
  key: string;
  name: string;
  when?: () => boolean;
  page: ComponentType<{ close: () => void }>;
}[] = [
  { key: 'fiction', name: 'About this world', when: () => !!E.save?.cfg.fiction, page: FictionPage },
  { key: 'scripts', name: 'Writing', when: madeUp, page: Scripts },
  { key: 'money', name: 'Money', page: Cabinet },
  { key: 'traders', name: RULES.traders.name, when: madeUp, page: TradersPage },
  { key: 'classes', name: RULES.classes.name, when: () => madeUp() && !!E.f?.year, page: ClassesPage },
  { key: 'journeys', name: 'Journeys', when: () => madeUp() && !!E.f?.year, page: JourneysPage },
  { key: 'sky', name: 'The sky', when: madeUp, page: SkyTab },
  { key: 'gods', name: 'Gods', when: madeUp, page: Gods },
  {
    key: 'dead',
    name: 'The dead and the spirits',
    when: () => madeUp() && !!E.save?.cfg.nature,
    page: DeadPage,
  },
  { key: 'magic', name: 'Magic', when: () => !!E.m?.mana, page: MagicPage },
  { key: 'minds', name: RULES.machines.name, when: () => !!E.f?.minds, page: MachinesPage },
  { key: 'questions', name: PAGE.greatQuestions, page: Questions },
  { key: 'building', name: 'Ways to build', page: BuildingPage },
  { key: 'learning', name: RULES.learning.name, when: madeUp, page: LearningPage },
  { key: 'relics', name: RULES.relics.name, when: () => madeUp() && !!E.f?.year, page: RelicsPage },
  { key: 'games', name: 'Games', when: () => madeUp() && !!E.f?.year, page: GamesTab },
  { key: 'art', name: 'Art', when: () => madeUp() && !!E.f?.year, page: ArtPage },
  { key: 'metals', name: 'Smiths and alloys', page: MetalPage },
  { key: 'medicine', name: 'Medicine', page: MedicinePage },
  { key: 'energy', name: 'Energy', page: EnergyPage },
  { key: 'waste', name: RULES.waste.name, page: WastePage },
  { key: 'cases', name: 'Trials', when: () => madeUp() && !!E.f?.year, page: CasesPage },
  { key: 'outlaws', name: PAGE.outsideTheLaw, page: OutlawsPage },
  { key: 'woes', name: 'Calamities', page: Woes },
  { key: 'wars', name: 'Wars', when: () => !!E.f?.year, page: WarsPage },
  {
    key: 'alliances',
    name: 'Alliances',
    when: () => (E.f?.pols ?? []).filter(p => !p.died).length > 2,
    page: Alliances,
  },
];
