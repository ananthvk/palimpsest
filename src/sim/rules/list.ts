// Every law of a world, in one table. A law is a system that runs once a year. Each can be switched off, each can have its
// chances made rarer or likelier, and some have numbers of their own. The page of laws is built from this table alone, so
// a new law only needs an entry here and a line in step.ts, and it has its switch, its sliders and its description.
import { LAWS_ON } from '../words/groups';
export type Group = (typeof LAWS_ON)[keyof typeof LAWS_ON];
/** Least, most, usual, and what the number means. */
export type Num = [number, number, number, string];
/** Laws that belong to one world of fiction, by its key. */
export type Fiction = import('../fiction').FictionKey;
export interface Rule {
  name: string;
  /** What it does, for somebody who has never seen the game. */ says: string;
  group: Group;
  /** The world cannot go on without it, so there is no switch. */ core?: true;
  /** Nothing in it is left to chance, so there is no slider for that. */ sure?: true;
  nums?: Record<string, Num>;
  /** Only in worlds that have this. `souls` means a world with a nature of its own. */
  needs?: 'mana' | 'made up' | 'souls' | Fiction;
  /** Off until somebody switches it on. */ off?: true;
}
export const RULES = {
  skies: {
    group: LAWS_ON.ground,
    name: 'Fire and starlight',
    says: 'Thick air burns easily, and where nothing shields the ground a bad year of the sun ruins everything with a wire in it',
  },
  calamities: {
    group: LAWS_ON.ground,
    name: 'Calamities',
    says: 'Floods, eruptions, quakes, great waves, locusts and worse, each where the land makes it possible',
  },
  rivers: {
    group: LAWS_ON.ground,
    name: 'Rivers that move',
    says: 'Rivers carry mud from bare hills and lay it down on the plains. Between banks the bed rises above the fields, until the river breaks out, drowns the country and now and then takes another way to the sea. A careful court has it dug out in time',
    nums: {
      mud: [0, 6, 1, 'How much mud the rivers carry, where 1 is usual'],
      wild: [0, 8, 1, 'How often they break out and how easily they leave their beds, where 1 is usual'],
    },
  },
  seasons: {
    group: LAWS_ON.ground,
    name: 'Roads that open and shut',
    says: 'Snow shuts the passes, the thaw makes mud of the northern plains, and the great rains wash out tracks in the hot countries. Paving helps, rails help more, and a frozen river is a road for sledges',
    sure: true,
    nums: { long: [0, 2, 1, 'How long the bad months last, where 1 is usual'] },
  },
  accidents: {
    group: LAWS_ON.ground,
    name: 'Accidents',
    says: 'Mines, dams, powder stores, boilers, ships and reactors fail where people have them, more often where they are angry or in a hurry. Each disaster teaches some care, and quiet generations forget it. Magic that gets loose can spoil a town for centuries',
    nums: {
      often: [0, 10, 1, 'How often they happen, where 1 is usual'],
      spoils: [0, 1, 0.6, 'Chance that magic which gets loose beside a town leaves it changed'],
    },
  },
  soil: {
    group: LAWS_ON.ground,
    name: 'Worn land',
    says: 'Thin soil that feeds a crowd wears out, the people leave, and after some quiet generations the grass is back',
  },
  poison: {
    group: LAWS_ON.ground,
    name: 'Poisoned ground',
    says: 'What the worst weapons leave behind drifts with the wind, sinks into rivers and fades slowly',
  },
  energy: {
    group: LAWS_ON.ground,
    name: 'Nothing from nothing',
    says: 'All warmth and all work take energy from somewhere. Woods grow back slowly, coal and oil never, and the smoke stays in the air',
    nums: {
      need: [0, 5, 1, 'How much people burn, where 1 is usual'],
      harvest: [0, 6, 1, 'How much engines, power and made fertiliser add to a harvest, where 1 is usual'],
      fields: [0.1, 10, 1, 'How much coal and oil the ground holds, where 1 is usual'],
      warming: [0, 5, 1, 'How much the smoke warms the world, where 1 is usual'],
      hum: [0, 6, 1, 'How much power engines can draw out of ground that hums, where 1 is usual'],
      sun: [0, 6, 1, 'How much power people can catch from sun and wind, where 1 is usual'],
      atoms: [0, 6, 1, 'How much power there is in atoms, where 1 is usual'],
    },
  },
  waste: {
    group: LAWS_ON.work,
    name: 'What is left behind',
    says: 'Towns make sewage, rubbish and smoke, hospitals and atoms make worse, and used mana leaves dregs. It lies in the street until somebody moves it. Then it lies in the river, the sea, a heap or a poorer country, or it is burned, cleaned, used again, unmade or offered to a god, each at a price',
    nums: {
      made: [0, 5, 1, 'How much waste people make, where 1 is usual'],
      harm: [0, 5, 1, 'How much it hurts those who live with it, where 1 is usual'],
    },
  },
  seams: {
    group: LAWS_ON.ground,
    name: 'What lies deeper',
    says: 'Coal, oil and ores that nobody could reach are found when somebody has the tools to look',
  },
  people: {
    group: LAWS_ON.life,
    name: 'Birth, hunger and moving on',
    says: 'People are born where there is food, die where there is not, and walk towards better land',
    core: true,
    sure: true,
  },
  web: {
    group: LAWS_ON.life,
    name: 'Who eats whom',
    says: 'Plants live on light and water, grazers on plants, hunters on grazers. A country can be hunted empty',
    nums: {
      passes: [2, 20, 10, 'Part of the energy that reaches the next level, in hundredths'],
      hunting: [0, 5, 1, 'How hard people hunt, where 1 is usual'],
    },
  },
  keeping: {
    group: LAWS_ON.life,
    name: 'Food that spoils',
    says: 'Food rots on the road and in the store. Peoples find ways to keep it, and only then can towns grow large',
    nums: {
      rot: [0, 12, 2.4, 'Hundredths of a load that rot in a day, before anybody does anything about it'],
      wits: [0, 8, 1, 'How quickly people find ways to keep it, where 1 is usual'],
    },
  },
  hauling: {
    group: LAWS_ON.life,
    name: 'Bread that travels',
    says: 'What the fields have over goes to the towns of the same realm, as far as wheels, ships and rails can bring it. People follow it. So towns grow with the crafts of the field and the road, and what is eaten in one place is not eaten in another',
    sure: true,
    nums: {
      spare: [0, 3, 1, 'How much of a harvest can be spared, where 1 is usual'],
      pull: [
        0.8,
        1.4,
        1.2,
        'How much the size of a town draws bread to it. Above 1 the first town outgrows the others',
      ],
    },
  },
  herbs: {
    group: LAWS_ON.life,
    name: 'What plants do',
    says: 'Roots, bark and flowers heal, wake, kill or bring visions. People find out by trying, mix them, grow used to them, forbid them and fight over them',
    nums: {
      wits: [0, 8, 1, 'How often people try a new plant, where 1 is usual'],
      craft: [0, 8, 1, 'How often somebody mixes something new, where 1 is usual'],
      craving: [0, 4, 1, 'How hard it is to stop, where 1 is usual'],
    },
  },
  ills: {
    group: LAWS_ON.life,
    name: 'Causes of sickness',
    says: 'Each sickness has one true cause. People guess, ring bells, boil water, and one day somebody counts',
    nums: { tries: [0, 8, 1, 'How often people try something against sickness, where 1 is usual'] },
  },
  disease: {
    group: LAWS_ON.life,
    name: 'Sickness',
    says: 'Sickness breaks out in crowds and travels along the roads that trade does',
  },
  beasts: {
    group: LAWS_ON.life,
    name: 'Great beasts',
    says: 'Old creatures with a will of their own, that guard, bargain, raid or sleep',
  },
  blood: {
    group: LAWS_ON.life,
    name: 'Blood',
    says: 'What parents pass on, what changes in the passing, and children of two kinds',
    needs: 'made up',
  },
  knowledge: {
    group: LAWS_ON.peoples,
    name: 'Finding things out',
    says: 'People find out what their land and their needs lead them to, and learn the rest from neighbours',
    core: true,
  },
  decayKnowledge: {
    group: LAWS_ON.peoples,
    name: 'Forgetting',
    says: 'A craft that nobody practises any more is lost',
  },
  still: {
    group: LAWS_ON.peoples,
    name: 'Peoples that stand still',
    says: 'With no strangers, no doubt and no hunger a people can live the same year for a thousand years',
  },
  custom: {
    group: LAWS_ON.peoples,
    name: 'Ways of life',
    says: 'Speech and customs drift, and spread from those who are admired or feared',
  },
  letters: {
    group: LAWS_ON.peoples,
    name: 'Writing',
    says: 'Peoples take their letters from a parent, a holy book or a neighbour, and change them',
  },
  ethnogenesis: {
    group: LAWS_ON.peoples,
    name: 'New peoples',
    says: 'Those who live apart for long enough, or together for long enough, become somebody else',
  },
  peoples: {
    group: LAWS_ON.peoples,
    name: 'Peoples of other kinds',
    says: 'What happens where different kinds of people live side by side, and which of them fade',
  },
  thought: {
    group: LAWS_ON.peoples,
    name: 'The great questions',
    says: 'How large is the world, what are the stars, where does sickness come from: people ask, answer and quarrel about it',
  },
  marvels: {
    group: LAWS_ON.peoples,
    name: 'Marvels',
    says: 'Books, inventors, voyages and other things that one person begins',
  },
  bands: {
    group: LAWS_ON.power,
    name: 'Bands and camps',
    says: 'Small groups outside any realm that roam, trade, raid and sometimes settle',
  },
  stateBirth: {
    group: LAWS_ON.power,
    name: 'The first realms',
    says: 'Where many people live close together, somebody ends up in charge',
  },
  rule: {
    group: LAWS_ON.power,
    name: 'Rulers',
    says: 'Rulers age, choose, spend, die and are followed by somebody else',
    core: true,
    nums: {
      risings: [
        0,
        100,
        1,
        'How often a rising becomes a country of its own, where 1 is usual and 0 is never',
      ],
    },
  },
  statutes: {
    group: LAWS_ON.power,
    name: 'Law books',
    says: 'Each realm keeps laws that came from its customs, its rulers and its accidents',
  },
  intrigue: {
    group: LAWS_ON.power,
    name: 'Plots at court',
    says: 'Houses scheme, spies listen, and somebody is always owed something',
  },
  outlaws: {
    group: LAWS_ON.power,
    name: 'People outside the law',
    says: 'Robbers, pirates, smugglers, dealers, assassins and those who collect rent on other people’s fear. They begin where there is something to take and nobody watching, follow the trade routes, buy judges, fight each other, and end on a rope, in an office or on a throne',
    nums: {
      often: [0, 8, 1, 'How many begin, where 1 is usual'],
      law: [0, 5, 1, 'How hard the law looks for them, where 1 is usual'],
      knives: [0, 8, 1, 'How often somebody pays for a murder, where 1 is usual'],
    },
  },
  family: {
    group: LAWS_ON.power,
    name: 'Marriage and inheritance',
    says: 'Each people settles how to marry, what a child born outside a marriage is worth and who inherits, from its land and from what has gone wrong before. Ruling families live by it, and now and then fight over it',
    nums: {
      war: [0, 3, 1, 'How easily brothers and sisters fight over a crown, where 1 is usual'],
      outside: [0, 5, 1, 'How many children are born outside a marriage, where 1 is usual'],
      change: [0, 5, 1, 'How willing peoples are to change such customs, where 1 is usual'],
    },
  },
  vices: {
    group: LAWS_ON.power,
    name: 'Vices and virtues',
    says: 'What a ruler cannot resist, and what a ruler will not do, and what follows from both',
  },
  unity: {
    group: LAWS_ON.power,
    name: 'One faith, one people',
    says: 'Some rulers want everybody to be the same. Some people bow, some leave, some rise',
  },
  regions: {
    group: LAWS_ON.power,
    name: 'Regions that go their own way',
    says: 'The parts of a large realm grow apart from the capital, more so where they are far, different or have no enemy to fear together',
    nums: {
      pull: [0, 4, 1, 'How strongly regions want to rule themselves'],
      distance: [0, 4, 1, 'How much distance from the capital counts'],
      peace: [0, 4, 1, 'How much it loosens a realm to have no rival'],
      grants: [0, 2, 1, 'How readily a capital grants self rule'],
      plots: [0, 4, 1, 'How often regions conspire and leave together'],
      minds: [0.1, 5, 1, 'How many provinces one court can look after, where 1 is usual'],
    },
  },
  leagues: { group: LAWS_ON.power, name: 'Leagues', says: 'Realms bind themselves together, and fall out' },
  banners: {
    group: LAWS_ON.power,
    name: 'Banners',
    says: 'A realm makes a flag when it needs to be told apart',
  },
  diplomacy: {
    group: LAWS_ON.war,
    name: 'Neighbours',
    says: 'Fear, envy, old wars and marriages decide who fights whom',
    core: true,
    nums: {
      swallow: [0, 3, 1, 'How often a beaten realm vanishes whole, where 1 is usual'],
      peace: [0, 5, 1, 'How readily those at war come to terms before they are worn out, where 1 is usual'],
      temper: [0, 5, 1, 'How easily a ruler goes to war with a neighbour, where 1 is usual'],
    },
  },
  raids: {
    group: LAWS_ON.war,
    name: 'Raids',
    says: 'Small fights short of war: cattle taken by night, a boundary stone moved by hand',
  },
  tactics: {
    group: LAWS_ON.war,
    name: 'Ways of war',
    says: 'Somebody tries a new way to fight. It works, and the losers copy it',
  },
  lines: {
    group: LAWS_ON.war,
    name: 'Bread for armies',
    says: 'An army eats what it finds and what is carried to it. Far from home it goes hungry, and wagons can be burned',
    nums: {
      raiders: [0, 5, 1, 'How often raiders find the wagons, where 1 is usual'],
      forage: [0, 1, 0.45, 'How well an army can live off the land'],
    },
  },
  scramble: {
    group: LAWS_ON.war,
    name: 'Wars over goods',
    says: 'What is dear at home and lies in the ground of somebody else is worth a war, even across a sea',
    nums: { will: [0, 8, 1, 'How ready realms are to fight for goods, where 1 is usual'] },
  },
  forts: { group: LAWS_ON.war, name: 'Forts', says: 'Strong places are built where armies have to pass' },
  late: {
    group: LAWS_ON.war,
    name: 'The last weapons',
    says: 'When there is nothing left to invent, the question is whether anybody can stop',
  },
  shelters: {
    group: LAWS_ON.war,
    name: 'Shelters',
    says: 'Some go below when the worst happens. Later a door opens',
  },
  civics: {
    group: LAWS_ON.work,
    name: 'What towns build',
    says: 'Towns build what they lack: wells after thirst, walls after fire, watch houses after theft',
  },
  bloodlines: {
    group: LAWS_ON.peoples,
    name: 'Blood that carries something',
    says: 'Whoever drank from an ancient beast, was its friend, was born where the ground hums or descends from a god has something the children keep a part of',
    nums: {
      often: [0, 5, 1, 'How often such a family begins'],
      keeps: [0.5, 1.4, 1, 'How much of it a child keeps'],
      lies: [0, 8, 1, 'How often a weak house makes it up'],
    },
    needs: 'made up',
  },
  learning: {
    group: LAWS_ON.work,
    name: 'Masters and pupils',
    says: 'A craft lives in those who have it, and passes on by being taught. Each people finds its own way to teach. What nobody was told is lost',
    nums: {
      pupils: [0, 5, 1, 'How readily masters take pupils'],
      alone: [0, 5, 1, 'How often somebody works a craft out alone'],
      reform: [0, 6, 1, 'How often a people changes how it teaches'],
      weight: [0, 4, 1, 'How much good masters matter for war, health, trade and thought'],
    },
    needs: 'made up',
  },
  art: {
    group: LAWS_ON.work,
    name: 'Art',
    says: 'Towns with more than they eat carve, weave and paint what they see. Schools rise against their teachers, and pieces are stolen, smashed and lost',
    nums: {
      muse: [0, 6, 1, 'How much is made'],
      revolt: [0, 6, 1, 'How often the young have had enough'],
    },
    needs: 'made up',
  },
  records: {
    group: LAWS_ON.peoples,
    name: 'Never before',
    says: 'People remember that nothing like it had ever been: the largest town, the longest war, the faith that reaches everywhere. Each time it takes more',
    nums: { far: [0.2, 5, 1, 'How far beyond the last record something must go before it is told'] },
  },
  games: {
    group: LAWS_ON.peoples,
    name: 'Games',
    says: 'A people makes up a game from the ground it lives on. Neighbours copy it and get a rule wrong. Where many realms play the same one they meet for it every few years, and rulers sometimes forbid the game of those they rule',
    nums: {
      bend: [0, 3, 1, 'How often a game comes out differently when it is copied'],
      meets: [0, 8, 1, 'How often a town invites the other realms'],
      peace: [0, 10, 1, 'How much meeting for a week mends between two realms'],
      bans: [0, 8, 1, 'How often a ruler forbids the game of another people'],
    },
    needs: 'made up',
  },
  feasts: {
    group: LAWS_ON.peoples,
    name: 'Feasts',
    says: 'A people keeps the days on which the land gives something, and the days on which something happened to it. The reason is forgotten before the feast is, priests bring a new one, and whoever rules a people by force learns to fear its feast days',
    nums: {
      joy: [0, 6, 1, 'How much a feast takes the edge off things'],
      remembers: [0, 3, 1, 'How often a victory, a sickness or a ruin gets a day of its own'],
      forgets: [0, 6, 1, 'How fast people forget what a feast is for'],
      claims: [0, 6, 1, 'How often priests take a feast over'],
      bans: [0, 8, 1, 'How often a ruler forbids the feast of another people'],
      riots: [0, 8, 1, 'How often a feast day under foreign rule ends in stones'],
    },
    needs: 'made up',
  },
  companies: {
    group: LAWS_ON.war,
    name: 'Soldiers for hire',
    says: 'An army that is sent home without its wages stays together under a captain and fights for whoever pays. Without pay it changes sides, helps itself in a town, or takes the throne it is guarding',
    nums: {
      begin: [0, 3, 1, 'How often a war leaves such a company behind'],
      price: [0, 4, 1, 'What they cost'],
      worth: [0, 3, 1, 'What they add to an army'],
      throne: [0, 8, 1, 'How often a captain who is not paid takes the crown'],
    },
    needs: 'made up',
  },
  drowned: {
    group: LAWS_ON.peoples,
    name: 'Towns under the sea',
    says: 'Where the ground sank with a town on it, the town is still there. Survivors settle elsewhere, nets catch on roofs, scholars come to doubt it, and one day a diver goes to look',
    needs: 'made up',
  },
  flight: {
    group: LAWS_ON.peoples,
    name: 'People who run',
    says: 'A town that is sacked, starved, burned or told how to pray loses people by the road. They walk to a town that may let them in, live there in a quarter of their own and teach what they know. Some go home, some are driven on, and most are from there one day',
    nums: {
      run: [0, 4, 1, 'How many leave when something happens'],
      teach: [0, 8, 1, 'How often they teach the town something'],
      home: [0, 6, 1, 'How often some of them go home'],
      drive: [0, 8, 1, 'How often a town drives them out'],
      trade: [0, 8, 1, 'What relatives in other towns are worth to a market'],
    },
    needs: 'made up',
  },
  traders: {
    group: LAWS_ON.work,
    name: 'Houses of trade',
    says: 'A family in a rich market puts cousins in the towns along the road and lends to kings. A king who does not pay can bring it down, and then every market it was in suffers. Others are robbed by a ruler who owes them money, or buy a small throne',
    nums: {
      begin: [0, 4, 1, 'How often one begins'],
      rate: [0, 4, 1, 'What a loan costs'],
      refuse: [0, 6, 1, 'How often a king refuses to pay'],
      seized: [0, 8, 1, 'How often a ruler takes everything they have'],
      throne: [0, 8, 1, 'How often such a family takes a small realm over'],
      helps: [0, 4, 1, 'What an office does for a market'],
      run: [0, 6, 1, 'How easily people come for their money when a house is doubted'],
      craze: [0, 6, 1, 'How often they bet on a price'],
      crash: [0, 2, 1, 'How hard a failure hits the markets'],
    },
    needs: 'made up',
  },
  trials: {
    group: LAWS_ON.power,
    name: 'Trials',
    says: 'Now and then somebody stands before a court because of a law of the land. The world knows whether they did it, and the court only knows what it is told. A judge can be bought, a stranger is believed less, and pain makes people confess. A wrong verdict can come out after years, and then the law may change because of one name',
    nums: {
      often: [0, 8, 1, 'How many cases are heard of, where 1 is usual'],
      did: [0, 1.5, 1, 'How often the accused did it, where 1 is usual'],
      paid: [0, 5, 1, 'How often judges are paid'],
      out: [0, 8, 1, 'How often the truth comes out'],
      change: [0, 2.5, 1, 'How often a case changes the law'],
    },
    needs: 'made up',
  },
  classes: {
    group: LAWS_ON.work,
    name: 'Rich and poor',
    says: 'How far apart people live follows from who owns the land and who works it. Where the distance grows, people of one trade band together and stop working. They win, or starve, or are shot at, and sometimes a whole realm stands still. After a plague hands are dear',
    nums: {
      gap: [0, 2, 1, 'How uneven towns become'],
      anger: [0, 5, 1, 'How much people mind'],
      bands: [0, 5, 1, 'How often they band together and stop working'],
      soldiers: [0, 4, 1, 'How often soldiers are sent'],
    },
    needs: 'made up',
  },
  journeys: {
    group: LAWS_ON.peoples,
    name: 'Journeys',
    says: 'Behind the lands a people knows, its map is empty. Now and then somebody goes to look, notes what is there, and comes home with a book, a new skill, or not at all. Whoever is missed is searched for. When people learn to fly it ends, because nothing is left to find',
    nums: {
      begin: [0, 6, 1, 'How often somebody sets out'],
      danger: [0, 5, 1, 'How often somebody does not come back'],
      learn: [0, 1.8, 1, 'How often they bring home something useful to know'],
      worth: [0, 5, 1, 'What a journey is worth to the market at home'],
    },
    needs: 'made up',
  },
  relics: {
    group: LAWS_ON.work,
    name: 'Legendary things',
    says: 'A great master makes one thing to be remembered by. It is inherited, stolen, lost and found, and everything that happens to it is written down',
    nums: {
      made: [0, 10, 1, 'How often a master makes such a thing'],
      weight: [0, 4, 1, 'How much it helps whoever has it'],
      words: [0, 4, 1, 'How much force the words on it have, where the ground hums'],
    },
    needs: 'made up',
  },
  metals: {
    group: LAWS_ON.work,
    name: 'From ore to metal',
    says: 'A metal is a row of numbers. Ore melts when the furnace is hot enough, alloys take after their parts, and the best metal for a thing is worked out',
    nums: {
      heat: [0.5, 2, 1, 'How hot furnaces get, where 1 is usual'],
      wits: [0, 6, 1, 'How often smiths try something new'],
      arms: [0, 4, 1, 'How much better metal is worth in war'],
      sky: [0, 20, 1, 'How often metal falls from the sky'],
    },
  },
  building: {
    group: LAWS_ON.work,
    name: 'What houses are made of',
    says: 'Towns build with what lies near and what they can pay for. Wood burns, mud melts, stone stays. Styles travel, mix and die',
    nums: {
      lasts: [0.2, 5, 1, 'How long houses stand, where 1 is usual'],
      fire: [0, 8, 1, 'How often towns burn'],
      copy: [0, 5, 1, 'How much towns copy the towns they trade with'],
      mix: [0, 6, 1, 'How often two styles become a third'],
      fashion: [0, 5, 1, 'How soon people tire of a way of building'],
    },
  },
  sprawl: {
    group: LAWS_ON.work,
    name: 'Cities that touch',
    says: 'Two great cities that grow into each other become one place with one name',
  },
  commerce: {
    group: LAWS_ON.work,
    name: 'Trade',
    says: 'Roads and sea lanes join places that have what the other lacks',
  },
  waterways: {
    group: LAWS_ON.work,
    name: 'Trade on the rivers',
    says: 'A boat carries what twenty carts cannot. Goods follow the rivers where there are boats, towns grow where loads change hands, and where carts keep going from one water to the next somebody digs a canal. Armies are fed that way too',
    nums: {
      pace: [0.3, 3, 1, 'How much easier water is than a road, where 1 is usual'],
      gain: [0, 2, 0.35, 'How much more a trade route brings when all of it goes by river'],
      canals: [0, 5, 1, 'How readily canals are dug, where 1 is usual'],
    },
  },
  bridges: {
    group: LAWS_ON.work,
    name: 'Bridges',
    says: 'Where enough goods must cross a river somebody builds a bridge, of logs, rope, roots, boats, stone or steel, as the place and its people have it. Floods and armies take it, and it falls when nobody mends it. A river that is bridged guards nobody',
    nums: { eager: [0, 6, 1, 'How readily bridges are built, where 1 is usual'] },
  },
  economy: {
    group: LAWS_ON.work,
    name: 'Money and prices',
    says: 'Goods are dear where they are rare. Out of that come coins, debts, booms and ruin',
  },
  ruins: {
    group: LAWS_ON.work,
    name: 'Ruins',
    says: 'Towns stand on older towns, and people dig up what was lost',
  },
  belief: { group: LAWS_ON.belief, name: 'Faiths', says: 'Prophets, splits, missions and doubt' },
  wonders: {
    group: LAWS_ON.belief,
    name: 'Great works',
    says: 'Temples, walls and towers that take longer than a life',
  },
  heavens: {
    group: LAWS_ON.belief,
    name: 'The sky and its stories',
    says: 'What people see above them, and the calendar and tales they make from it',
    needs: 'made up',
  },
  divine: {
    group: LAWS_ON.belief,
    name: 'Gods',
    says: 'What enough people pray to begins to answer. Gods rise, quarrel, fade and are forgotten',
    needs: 'made up',
  },
  godhood: {
    group: LAWS_ON.belief,
    name: 'Steps to godhood',
    says: 'Whoever is prayed to climbs, from a name to a shrine to half a god, and half gods go to war. Gods climb too, from new to true, and any that is not high enough can be killed. One that holds more than it can carry lets it out on its people, or comes apart into two',
    nums: {
      climb: [0, 5, 1, 'How easily gods rise, where 1 is usual'],
      field: [0, 4, 1, 'What half a god is worth in a battle, where 1 is usual'],
      die: [0, 6, 1, 'How easily gods die, where 1 is usual'],
      strain: [0, 5, 1, 'How fast a god that holds too much comes apart. 0 lets gods grow without a bound'],
    },
    needs: 'made up',
  },
  engines: {
    group: LAWS_ON.belief,
    name: 'Gods and engines',
    says: 'Who knows how a thing is done needs no god to do it, and who has a god for it need not know how. Realms lean one way or the other, by what each has done for them and to them. Gods hear less where engines run, engines are slower where gods watch, and each side sometimes hits the other. A few realms learn to live with both',
    nums: {
      gods: [0, 4, 1, 'How much gods weigh with people, where 1 is usual'],
      engines: [0, 4, 1, 'How much engines weigh with people, where 1 is usual'],
      clash: [0, 6, 1, 'How often the two come to blows, where 1 is usual'],
    },
    needs: 'made up',
  },
  souls: {
    group: LAWS_ON.belief,
    name: 'Souls',
    says: 'What can think leaves a soul when it dies. Each goes back into the quiet after a while and is born again, and a new one only grows when nobody is waiting. Gods that have answered make lands for their dead. Whoever finds no way in stays near home, haunts it, is put to work by those who bind the dead, or is eaten',
    nums: {
      haunts: [0, 6, 1, 'How many of the dead stay, where 1 is usual'],
      possess: [0, 8, 1, 'How often the murdered put on a ruler'],
      binders: [0, 8, 1, 'How many people learn to use the dead'],
      feast: [0, 8, 1, 'How hungry dark gods are'],
      thin: [0, 5, 1, 'How hard it is on births when souls run short'],
    },
    needs: 'souls',
  },
  spirits: {
    group: LAWS_ON.belief,
    name: 'Spirits',
    says: 'A river, a wood or a dead queen that was talked to for long enough wakes, and stays. Spirits help and harm, and sign contracts with rulers: something they can give, for a price that is a nuisance in the end',
    nums: {
      wake: [0, 8, 1, 'How often things wake by themselves'],
      sign: [0, 8, 1, 'How often rulers go and ask'],
    },
    needs: 'souls',
  },
  rebirth: {
    group: LAWS_ON.belief,
    name: 'Rebirth',
    says: 'Now and then somebody is born who remembers bits of a life before. Rulers may come back to claim what was theirs, and when somebody you follow dies you can look for who they are next',
    nums: { often: [0, 20, 1, 'How often a ruler has been somebody before'] },
    needs: 'souls',
    off: true,
  },
  goingback: {
    group: LAWS_ON.strange,
    name: 'Going back',
    says: 'The page of a dead ruler gets a button. It turns the world back to the first day of the reign, and the ruler knows everything that is going to happen, down to how it ends',
    needs: 'made up',
    off: true,
  },
  machines: {
    group: LAWS_ON.strange,
    name: 'Machines that think',
    says: 'Late in history something wakes that was built to count',
  },
  heights: {
    group: LAWS_ON.strange,
    name: 'Cities above and below',
    says: 'Cities that float, and cities that never see the sun',
  },
  magic: {
    group: LAWS_ON.strange,
    name: 'Magic',
    says: 'Power is drawn from somewhere, held somehow and paid for by somebody. What is used up comes back slowly. Those who understand it waste less and die less',
    nums: {
      force: [0, 4, 1, 'How much magic can do'],
      price: [0, 4, 1, 'How much it costs and wastes'],
      wild: [0, 8, 1, 'How often it gets away from its masters'],
    },
    needs: 'mana',
  },
  shadow: {
    group: LAWS_ON.belief,
    name: 'The shadow',
    says: 'A dark power grows while its realm stands, lends its armies strength, and draws in everybody who leans its way. It looks for the ring it lost. If somebody destroys the ring first, that is the end of it',
    nums: {
      grows: [0, 6, 1, 'How fast it grows, where 1 is usual'],
      arms: [0, 3, 1, 'What it adds to its armies, where 1 is usual'],
      pull: [0, 6, 1, 'How hard it pulls at others, where 1 is usual'],
      find: [0, 20, 1, 'How likely it is to find the ring, where 1 is usual'],
      quest: [0, 20, 1, 'How likely somebody is to destroy the ring, where 1 is usual'],
    },
    needs: 'middle-earth',
  },
  westward: {
    group: LAWS_ON.peoples,
    name: 'The elves are leaving',
    says: 'Some elves take ship every year and do not come back. Once their rings have lost their power, many more do',
    sure: true,
    nums: { sails: [0, 10, 1, 'How many go, where 1 is usual'] },
    needs: 'middle-earth',
  },
  paths: {
    group: LAWS_ON.strange,
    name: 'The paths of the Beyonders',
    says: 'People drink their way up 22 paths. There is only so much power on each, so the top is narrow, and whoever climbs before the last step is digested may stop being a person',
    nums: {
      madness: [0, 6, 1, 'How easily they lose control, where 1 is usual'],
      recruits: [0, 6, 1, 'How often somebody new begins, where 1 is usual'],
      hunts: [0, 3, 1, 'How often churches go after the others, where 1 is usual'],
      escapes: [0, 20, 1, 'How often a sealed artifact gets out, where 1 is usual'],
      arms: [0, 3, 1, 'What they add to armies, where 1 is usual'],
    },
    needs: 'mysteries',
  },
  stream: {
    group: LAWS_ON.strange,
    name: 'Scenarios and constellations',
    says: 'Trials fall on towns while gods look on. They back one survivor each, live on the stories that come of it, and pay in probability for everything they do openly',
    nums: {
      often: [0, 3, 1, 'How often a scenario opens, where 1 is usual'],
      kills: [0, 4, 1, 'How deadly it is, where 1 is usual'],
      price: [0, 6, 1, 'What an open act costs in probability, where 1 is usual'],
      arms: [0, 3, 1, 'What backed people add to armies, where 1 is usual'],
    },
    needs: 'omniscient',
  },
} as const satisfies Record<string, Rule>;
export type RuleKey = keyof typeof RULES;
/** The slider that every law of chance has: how much likelier its rare events are. */
export const ODDS: Num = [0, 8, 1, 'How often chance steps in, where 1 is usual'];
