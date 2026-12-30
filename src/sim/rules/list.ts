// Every law of a world, in one table. A law is a system that runs once a year. Each can be switched off, each can have its
// chances made rarer or likelier, and some have numbers of their own. The page of laws is built from this table alone, so
// a new law only needs an entry here and a line in step.ts, and it has its switch, its sliders and its description.
export type Group =
  | 'The sky and the ground'
  | 'Life'
  | 'Peoples'
  | 'Power'
  | 'War'
  | 'Work and trade'
  | 'Belief'
  | 'Stranger things';
/** Least, most, usual, and what the number means. */
export type Num = [number, number, number, string];
export interface Rule {
  name: string;
  /** What it does, for somebody who has never seen the game. */ says: string;
  group: Group;
  /** The world cannot go on without it, so there is no switch. */ core?: true;
  /** Nothing in it is left to chance, so there is no slider for that. */ sure?: true;
  nums?: Record<string, Num>;
  /** Only in worlds that have this. */ needs?: 'mana' | 'made up';
}
export const RULES = {
  skies: {
    group: 'The sky and the ground',
    name: 'Fire and starlight',
    says: 'Thick air burns easily, and where nothing shields the ground a bad year of the sun ruins everything with a wire in it',
  },
  calamities: {
    group: 'The sky and the ground',
    name: 'Calamities',
    says: 'Floods, eruptions, quakes, great waves, locusts and worse, each where the land makes it possible',
  },
  soil: {
    group: 'The sky and the ground',
    name: 'Worn land',
    says: 'Thin soil that feeds a crowd wears out, the people leave, and after some quiet generations the grass is back',
  },
  poison: {
    group: 'The sky and the ground',
    name: 'Poisoned ground',
    says: 'What the worst weapons leave behind drifts with the wind, sinks into rivers and fades slowly',
  },
  seams: {
    group: 'The sky and the ground',
    name: 'What lies deeper',
    says: 'Coal, oil and ores that nobody could reach are found when somebody has the tools to look',
  },
  people: {
    group: 'Life',
    name: 'Birth, hunger and moving on',
    says: 'People are born where there is food, die where there is not, and walk towards better land',
    core: true,
    sure: true,
  },
  disease: {
    group: 'Life',
    name: 'Sickness',
    says: 'Sickness breaks out in crowds and travels along the roads that trade does',
  },
  beasts: {
    group: 'Life',
    name: 'Great beasts',
    says: 'Old creatures with a will of their own, that guard, bargain, raid or sleep',
  },
  blood: {
    group: 'Life',
    name: 'Blood',
    says: 'What parents pass on, what changes in the passing, and children of two kinds',
    needs: 'made up',
  },
  knowledge: {
    group: 'Peoples',
    name: 'Finding things out',
    says: 'People find out what their land and their needs lead them to, and learn the rest from neighbours',
    core: true,
  },
  decayKnowledge: {
    group: 'Peoples',
    name: 'Forgetting',
    says: 'A craft that nobody practises any more is lost',
  },
  still: {
    group: 'Peoples',
    name: 'Peoples that stand still',
    says: 'With no strangers, no doubt and no hunger a people can live the same year for a thousand years',
  },
  custom: {
    group: 'Peoples',
    name: 'Ways of life',
    says: 'Speech and customs drift, and spread from those who are admired or feared',
  },
  letters: {
    group: 'Peoples',
    name: 'Writing',
    says: 'Peoples take their letters from a parent, a holy book or a neighbour, and change them',
  },
  ethnogenesis: {
    group: 'Peoples',
    name: 'New peoples',
    says: 'Those who live apart for long enough, or together for long enough, become somebody else',
  },
  peoples: {
    group: 'Peoples',
    name: 'Peoples of other kinds',
    says: 'What happens where different kinds of people live side by side, and which of them fade',
  },
  thought: {
    group: 'Peoples',
    name: 'The great questions',
    says: 'How large is the world, what are the stars, where does sickness come from: people ask, answer and quarrel about it',
  },
  marvels: {
    group: 'Peoples',
    name: 'Marvels',
    says: 'Books, inventors, voyages and other things that one person begins',
  },
  bands: {
    group: 'Power',
    name: 'Bands and camps',
    says: 'Small groups outside any realm that roam, trade, raid and sometimes settle',
  },
  stateBirth: {
    group: 'Power',
    name: 'The first realms',
    says: 'Where many people live close together, somebody ends up in charge',
  },
  rule: {
    group: 'Power',
    name: 'Rulers',
    says: 'Rulers age, choose, spend, die and are followed by somebody else',
    core: true,
  },
  statutes: {
    group: 'Power',
    name: 'Law books',
    says: 'Each realm keeps laws that came from its customs, its rulers and its accidents',
  },
  intrigue: {
    group: 'Power',
    name: 'Plots at court',
    says: 'Houses scheme, spies listen, and somebody is always owed something',
  },
  vices: {
    group: 'Power',
    name: 'Vices and virtues',
    says: 'What a ruler cannot resist, and what a ruler will not do, and what follows from both',
  },
  unity: {
    group: 'Power',
    name: 'One faith, one people',
    says: 'Some rulers want everybody to be the same. Some people bow, some leave, some rise',
  },
  leagues: { group: 'Power', name: 'Leagues', says: 'Realms bind themselves together, and fall out' },
  banners: { group: 'Power', name: 'Banners', says: 'A realm makes a flag when it needs to be told apart' },
  diplomacy: {
    group: 'War',
    name: 'Neighbours',
    says: 'Fear, envy, old wars and marriages decide who fights whom',
    core: true,
  },
  raids: {
    group: 'War',
    name: 'Raids',
    says: 'Small fights short of war: cattle taken by night, a boundary stone moved by hand',
  },
  tactics: {
    group: 'War',
    name: 'Ways of war',
    says: 'Somebody tries a new way to fight. It works, and the losers copy it',
  },
  forts: { group: 'War', name: 'Forts', says: 'Strong places are built where armies have to pass' },
  late: {
    group: 'War',
    name: 'The last weapons',
    says: 'When there is nothing left to invent, the question is whether anybody can stop',
  },
  shelters: {
    group: 'War',
    name: 'Shelters',
    says: 'Some go below when the worst happens. Later a door opens',
  },
  civics: {
    group: 'Work and trade',
    name: 'What towns build',
    says: 'Towns build what they lack: wells after thirst, walls after fire, watch houses after theft',
  },
  sprawl: {
    group: 'Work and trade',
    name: 'Cities that touch',
    says: 'Two great cities that grow into each other become one place with one name',
  },
  commerce: {
    group: 'Work and trade',
    name: 'Trade',
    says: 'Roads and sea lanes join places that have what the other lacks',
  },
  economy: {
    group: 'Work and trade',
    name: 'Money and prices',
    says: 'Goods are dear where they are rare. Out of that come coins, debts, booms and ruin',
  },
  ruins: {
    group: 'Work and trade',
    name: 'Ruins',
    says: 'Towns stand on older towns, and people dig up what was lost',
  },
  belief: { group: 'Belief', name: 'Faiths', says: 'Prophets, splits, missions and doubt' },
  wonders: {
    group: 'Belief',
    name: 'Great works',
    says: 'Temples, walls and towers that take longer than a life',
  },
  heavens: {
    group: 'Belief',
    name: 'The sky and its stories',
    says: 'What people see above them, and the calendar and tales they make from it',
    needs: 'made up',
  },
  divine: {
    group: 'Belief',
    name: 'Gods',
    says: 'What enough people pray to begins to answer. Gods rise, quarrel, fade and are forgotten',
    needs: 'made up',
  },
  machines: {
    group: 'Stranger things',
    name: 'Machines that think',
    says: 'Late in history something wakes that was built to count',
  },
  heights: {
    group: 'Stranger things',
    name: 'Cities above and below',
    says: 'Cities that float, and cities that never see the sun',
  },
  magic: {
    group: 'Stranger things',
    name: 'Magic',
    says: 'Arts drawn from the ground, from words or from blood, each with a method and a cost',
    needs: 'mana',
  },
} as const satisfies Record<string, Rule>;
export type RuleKey = keyof typeof RULES;
/** The slider that every law of chance has: how much likelier its rare events are. */
export const ODDS: Num = [0, 8, 1, 'How often chance steps in, where 1 is usual'];
