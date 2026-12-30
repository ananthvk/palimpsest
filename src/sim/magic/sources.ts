// Where magic comes from. Each source is one idea that everything else follows from: how it can be held, what can be done
// with it and why, where it stops, who pays, and how it goes wrong. Nothing comes from nothing. For each of these there is
// also what people think before they know better, from the first guess to half of the truth. The truth is always `is`.
//
// To add a source, answer every question for it. In a text, {place}, {god}, {beast} and {plant} are filled in from the
// country of whoever believes it.
import type { Concept } from '../language';
import type { ActKey, MethodKey, Soil } from './parts';

/** The four things people argue about. */
export const ASKED = {
  what: 'What it is',
  limit: 'Where it stops',
  price: 'Who pays',
  fail: 'Why it goes wrong',
} as const;
export type Question = keyof typeof ASKED;
export const QUESTIONS = Object.keys(ASKED) as Question[];
export interface Answer {
  /** The first guess. */ first: string;
  /** Half of it. */ half: string;
  is: string;
}
export interface Source extends Record<Question, Answer> {
  word: string;
  sign: Concept;
  from: (s: Soil) => number;
  /** What everybody sees who watches it done. */ seen: string;
  /** How somebody first noticed it, by accident. */ noticed: string;
  /** What is used up where it is worked: the hum of the ground, the strength of the soil, crystals, or people. */
  draws: 'ground' | 'soil' | 'gems' | 'people';
  /** Which ways of holding it work, and why. */ holds: Partial<Record<MethodKey, string>>;
  /** What it can do, and how that follows. */ does: Partial<Record<ActKey, string>>;
  /** What a people loses that uses it a great deal. */
  toll: { births?: number; food?: number; unrest?: number; learn?: number };
  /** One word for the price. */ cost: string;
  /** What happens when it gets away. */ wrong: string;
}
export const SOURCES = {
  heat: {
    word: 'heat',
    sign: 'fire',
    from: s => 0.25 + 0.5 * s.cold + 0.3 * s.hot,
    seen: 'Frost forms around the person who works, and something else grows hot',
    noticed: 'held a dying fire in both hands and found that the hands stayed whole and the floor froze',
    draws: 'soil',
    what: {
      first: 'It is the breath of {god}, who is warm',
      half: 'Fire has a will, and moves when it is asked properly',
      is: 'It is ordinary heat. Nothing is made. Heat is taken out of the air, the ground and the body, and put somewhere else',
    },
    limit: {
      first: 'It stops when {god} is tired of listening',
      half: 'It is weaker in winter, because fire sleeps then',
      is: 'There is never more of it than the things nearby have to give, and it is always less at the far end than what was taken',
    },
    price: {
      first: 'It is free to those who deserve it',
      half: 'Cold hands are the price, and gloves prevent it',
      is: 'The ground pays. Fields where it is worked every year stay cold, and seed rots in them. Old masters lose fingers for the same reason',
    },
    fail: {
      first: 'Somebody present was not clean',
      half: 'The fire was asked for too much',
      is: 'When the air has no more heat to give, the working goes on and takes it from the nearest warm thing, which is a person',
    },
    holds: {
      hands: 'Skin feels where the warmth goes, which nothing else does as well',
      circle: 'A closed line keeps the cold inside it, so that it is known where the heat is taken from',
      engines: 'Metal takes the place of the body, and does not mind the frost',
      ink: 'The lines lead the heat along the skin and away from the heart',
    },
    does: {
      fire: 'Heat gathered on one spot sets it alight',
      heal: 'A fever is drawn off into a bowl of water, which boils',
      weather:
        'Air that has lost its heat drops its water, so it rains here and not where the wind was going',
      light: 'A wire is kept so hot that it glows',
      grow: 'Frost is kept off the seedlings, and put into a pond instead',
    },
    toll: { food: 0.07 },
    cost: 'warmth',
    wrong: 'The heat went out of everything at once. People were found standing, white, with their hands out',
  },
  ground: {
    word: 'the ground',
    sign: 'hill',
    from: s => 0.2 + s.mana,
    seen: 'Dust on the floor moves into lines, and the work is stronger in some places than in others',
    noticed: 'slept in the same field for a month and woke each night at the same hour',
    draws: 'ground',
    what: {
      first: 'Something large sleeps under {place}, and this is it breathing',
      half: 'Certain places are holy, and lend their strength to those who live there',
      is: 'A current runs through the rock in lines, as water runs in a river. It is there with or without people. A working is a mill wheel set into it',
    },
    limit: {
      first: 'It stops at the border, because the ground knows whose it is',
      half: 'It works only on the lines, and nobody knows why the lines are where they are',
      is: 'The strength falls with the distance from the line, and all who draw on one line share what is in it',
    },
    price: {
      first: 'The ground is glad to give',
      half: 'The ground must rest every seventh year',
      is: 'What is drawn is gone until it has flowed in again, which takes many years. Whoever lives further down the line has less, and is not asked',
    },
    fail: {
      first: 'The sleeper was woken',
      half: 'Too many people worked at once',
      is: 'When a line runs low it does not fade. It jumps, all at once, to the nearest way out',
    },
    holds: {
      circle: 'A circle is a dam: what flows in cannot flow out until the line is broken',
      runes: 'A cut sign has a depth, and the current settles in it like water in a ditch',
      dance: 'Many feet on one spot, in time, set the current swinging',
      engines: 'A rod is driven down to the line, and the current climbs it',
    },
    does: {
      ward: 'The current is made to run around a town and not under it, and pushes at whatever crosses',
      grow: 'Roots drink a little of it and grow as if the year had two summers',
      shape: 'Rock with the current in it softens, and sets again when it is let go',
      move: 'A slab with the current turned upside down is pushed away from the ground',
      make: 'Clay keeps the current for a day, and does until evening what it was last told',
    },
    toll: { unrest: 0.02 },
    cost: 'the strength of the place',
    wrong: 'The ground opened along a straight line, right through the houses, and hummed for a week',
  },
  crystal: {
    word: 'crystals',
    sign: 'star',
    from: s => 1.5 * s.gems,
    seen: 'A stone is bright before the work and grey after it',
    noticed: 'dropped a stone from an old mine and was thrown across the room by it',
    draws: 'gems',
    what: {
      first: 'The stones are the eyes of something old, and some are still open',
      half: 'Each stone has a spirit in it that can be spent',
      is: 'Certain crystals grow very slowly and store what the ground around them hums with. A stone is a full jar, no more',
    },
    limit: {
      first: 'A stone obeys only the hand that dug it',
      half: 'Bigger stones are braver',
      is: 'A stone gives back what went into it while it grew. That took ages, and is spent in a moment. Size matters less than how clear it is',
    },
    price: {
      first: 'Nothing is lost, since the stone is still there',
      half: 'A grey stone is resting, and will wake in time',
      is: 'A grey stone is empty. It would fill again in ten thousand years. The price is paid in mines, and one day there are none',
    },
    fail: {
      first: 'The stone was offended',
      half: 'Two stones of different colours were kept in one box',
      is: 'A crack lets everything out at once, and the next stone cracks from the blow',
    },
    holds: {
      engines: 'A stone in a metal frame lets go slowly, and the wheel turns evenly',
      runes: 'A sign cut into the face of the stone decides where it opens',
      glass: 'A lens sends what comes out one way, as it does with light',
      hands: 'Warm skin is enough to start a stone, though not to stop it',
    },
    does: {
      light: 'A stone that is let go very slowly only shines',
      move: 'A ring of stones pushes against the ground, and the load floats on the push',
      fire: 'A stone that is let go at once is a bomb',
      ward: 'Stones in a ring push against each other, and nothing passes between them until they are grey',
      make: 'A small clear stone in a clay chest is a heart that beats for a year',
    },
    toll: {},
    cost: 'crystals',
    wrong: 'The store went up, stone after stone. There is a lake there now, perfectly round',
  },
  blood: {
    word: 'life',
    sign: 'red',
    from: s => 0.5 * s.martial * (0.4 + s.war) + 0.4 * s.sick,
    seen: 'Somebody bleeds, and somebody else gets up',
    noticed:
      'bound up a stranger with a cut hand, and by evening the hand was whole and the healer could not stand',
    draws: 'people',
    what: {
      first: '{god} takes a gift and gives a gift',
      half: 'Blood remembers what a body should be like',
      is: 'What keeps a body alive can be handed to another body, as one candle lights the next. Only here the first one burns lower',
    },
    limit: {
      first: 'A brave heart has no limit',
      half: 'It works best between relatives',
      is: 'Nobody can give more than they have, and about a third is lost on the way. Between relatives a little less is lost',
    },
    price: {
      first: 'The scar is the price, and is worn with pride',
      half: 'The giver is tired for a week, and then well again',
      is: 'It does not come back. A year given is a year less at the end. Masters die young, and in most places this is thought to be the climate',
    },
    fail: {
      first: 'The giver was a coward',
      half: 'The blood was too old',
      is: 'Once it flows it follows the easier way, and that can be from the sick to the well',
    },
    holds: {
      ink: 'The lines under the skin lead it, so that no knife is needed',
      hands: 'Hand on hand is the shortest way from one body to another',
      brew: 'Blood in wine keeps what is in it for an hour',
      words: 'The words keep two hearts beating in time, and it is the beat that carries',
    },
    does: {
      heal: 'What one gives closes the wound of another',
      make: 'Clay that was given an hour of somebody’s life walks for an hour',
      ward: 'A line of blood at the door holds as long as the giver stays awake',
      mind: 'Two who share blood feel each other’s fear, and can calm it',
      grow: 'A field takes it as well as a person does',
    },
    toll: { births: 0.09 },
    cost: 'years of life',
    wrong: 'It ran the wrong way. The healers were found dead beside patients who had never felt better',
  },
  sap: {
    word: 'growth',
    sign: 'forest',
    from: s => 1.1 * s.trees + 0.3 * s.hunger,
    seen: 'One tree puts out leaves in winter, and those around it drop theirs',
    noticed: 'leaned on a very old tree with a broken arm and slept there for three nights',
    draws: 'soil',
    what: {
      first: 'The old trees are ancestors, and look after their own',
      half: 'A forest is one animal, and can be asked for things',
      is: 'Living wood holds a slow strength and passes it from root to root. It can be led out of one plant and into another, or into a person',
    },
    limit: {
      first: 'Only what was planted by one’s own family will answer',
      half: 'Old trees give more than young ones',
      is: 'It moves only through roots and only as fast as sap does, and it ends where the forest ends',
    },
    price: {
      first: 'The forest has plenty',
      half: 'For each working a tree must be planted',
      is: 'The other trees pay, and after them the soil. A country that lives by it has fine gardens with dead woods around them',
    },
    fail: {
      first: 'A tree was cut that should not have been',
      half: 'It was done in the wrong season',
      is: 'Growth does not know what it is growing. In a wound it can be flesh, and it can be root',
    },
    holds: {
      brew: 'Sap carries it, and a brew of {plant} is mostly sap',
      song: 'Wood swings with a long low note, and what is in it comes loose',
      hands: 'It can be felt through bark, by those who have the patience',
      knots: 'A living branch tied in a knot holds it back until it is untied',
    },
    does: {
      grow: 'What a wood would have grown in ten years goes into one field',
      heal: 'Flesh closes over a wound as bark closes over a cut',
      ward: 'A hedge is grown in one night that cannot be cut in ten',
      make: 'A figure of green wood takes root in the air and walks',
      see: 'What touches one end of a forest is felt at the other',
    },
    toll: { food: 0.08 },
    cost: 'woods and good soil',
    wrong: 'Everything grew. There were trees in the beds and grass in the lungs',
  },
  sound: {
    word: 'sound',
    sign: 'wind',
    from: s => 0.35 + 0.3 * s.high + 0.3 * s.open,
    seen: 'A note is held, and something across the room begins to shake',
    noticed: 'hummed at work, and saw the same cup crack on the same note three days in a row',
    draws: 'ground',
    what: {
      first: 'Each thing has a true name, and has to come when it hears it',
      half: 'Things are asleep, and a voice can wake them',
      is: 'Everything has a note at which it swings. The hum of the ground makes a small swing large, if the note is exactly right',
    },
    limit: {
      first: 'Only names given by {god} work',
      half: 'A louder voice does more',
      is: 'Loudness does nothing. The note must be exact, and it changes with cold and with damp, so that what works in one valley fails in the next',
    },
    price: {
      first: 'Words cost nothing',
      half: 'A singer’s voice wears out, as any tool does',
      is: 'The singer swings too. After some years the ears go, and then the memory, which is made of finer things',
    },
    fail: {
      first: 'A name was said wrong',
      half: 'Somebody else was making noise',
      is: 'A note a little too high finds something else that answers to it, such as the roof, or a bone',
    },
    holds: {
      song: 'Several voices correct one another, and stay on the note longer than one can',
      words: 'A fixed order of sounds is a way to remember a tune without knowing that it is one',
      runes: 'The grooves are cut so that the wind plays them',
      engines: 'A turning wheel with teeth keeps a note better than a throat',
    },
    does: {
      shape: 'On its own note stone runs like sand, for as long as the note is held',
      move: 'A slab that swings fast enough no longer presses on the ground',
      mind: 'A slow note under a voice makes a crowd breathe together, and then agree',
      heal: 'A stone in the kidney has a note of its own, and falls to dust on it',
      ward: 'A standing hum shakes arrows out of the air',
    },
    toll: { learn: 0.12 },
    cost: 'hearing, and then memory',
    wrong: 'The choir could not stop. The town fell down in the order of its height',
  },
  tide: {
    word: 'the tide',
    sign: 'sea',
    from: s => 1.0 * s.sea + 0.2 * s.river,
    seen: 'Water leans towards whoever works, also in a cup',
    noticed: 'saw the water in a bucket climb one side at the hour the harbour filled',
    draws: 'ground',
    what: {
      first: 'The sea is a mother, and calls everything home twice a day',
      half: 'The sea is stronger when the moon is watching',
      is: 'The moon pulls at everything, not only at water. The pull can be gathered, saved in water for some hours, and turned',
    },
    limit: {
      first: 'It works for those born by the sea',
      half: 'It works at high water, and fails far inland',
      is: 'It can be gathered only where the tide is, and is gone after half a day, wherever it was carried',
    },
    price: {
      first: 'The sea takes a swimmer now and then, and that is the price',
      half: 'What is taken at high water must be given back at low water',
      is: 'The next bay pays. Its water comes late or not at all, and its fish with it',
    },
    fail: {
      first: 'The sea was called by the wrong name',
      half: 'It was a night with no moon',
      is: 'What was held back all comes in at once when it is let go',
    },
    holds: {
      knots: 'A wet cord shrinks around the pull and keeps it until it is untied',
      circle: 'A ring of ditches fills and empties with the sea, and holds what is between',
      dance: 'Many bodies lean one way, and it is easier to lean with them',
      glass: 'A bowl of still water with the moon in it is the best measure there is',
    },
    does: {
      weather: 'Clouds are water too, and follow the pull. Rain that comes here is missed elsewhere',
      move: 'A load is made to fall sideways',
      see: 'Still water shows what stands by other water on the same tide',
      heal: 'Bad blood is drawn to one place, and let out there',
      ward: 'An army that wades finds that the ford has moved',
    },
    toll: { food: 0.04 },
    cost: 'the water of others',
    wrong: 'The sea came in as far as the market and took it along when it left',
  },
  belief: {
    word: 'belief',
    sign: 'temple',
    from: s => 1.0 * s.pious * s.pious + 0.2 * s.trade,
    seen: 'Nothing happens for one alone, and a great deal happens in front of a crowd',
    noticed: 'told a crowd a small lie about a healing, and it was true by the time everybody had gone home',
    draws: 'people',
    what: {
      first: 'It is {god}, who acts through the faithful',
      half: 'It is {god}, though other peoples get the same from other gods, which has to be explained',
      is: 'When many minds expect the same thing, it becomes a little likelier. It does not matter what they pray to, or whether it exists',
    },
    limit: {
      first: 'It stops where the unfaithful live',
      half: 'One doubter in the room spoils it',
      is: 'It grows with the number of those who expect it and falls with those who expect something else. It can only push what might have happened anyway',
    },
    price: {
      first: 'The offerings are the price',
      half: 'Those who pray are tired afterwards, as after any honest work',
      is: 'The crowd pays, with its own judgement. People who lend their certainty every week find it hard to doubt anything, and easy to follow anybody',
    },
    fail: {
      first: 'There was a sinner in the crowd',
      half: 'The crowd was thinking of something else',
      is: 'A crowd that is afraid expects what it fears, and gets that',
    },
    holds: {
      words: 'Said together, the words make a thousand people think one thing at one time',
      song: 'It is hard to doubt and sing at once',
      dance: 'After six hours nobody has a thought of their own',
      circle: 'What stands in the middle is what everybody looks at',
    },
    does: {
      luck: 'What a thousand people take for granted happens a little more often',
      heal: 'The sick who are sure of it get well more often than the others',
      mind: 'It is already in their heads, and only has to be turned',
      ward: 'A gate that everybody knows cannot be broken is harder to break',
      weather: 'Rain that was about to fall somewhere falls where it is expected, and not where it was',
    },
    toll: { unrest: 0.05, learn: 0.05 },
    cost: 'the ability to doubt',
    wrong: 'Somebody shouted that it had failed, and everybody believed that instead',
  },
  dream: {
    word: 'dreams',
    sign: 'moon',
    from: s => 0.35 + 0.3 * s.pious + 0.2 * s.grief - 0.2 * s.ordered,
    seen: 'Somebody sleeps, and knows things on waking that they were not told',
    noticed: 'dreamed of a neighbour’s kitchen, and the next day found the lost spoon there',
    draws: 'people',
    what: {
      first: 'The dead visit at night, and talk too quickly',
      half: 'The soul goes for walks',
      is: 'Sleeping minds leak a little, and in some places they leak into each other. A trained sleeper listens, and a very good one speaks',
    },
    limit: {
      first: 'One can go anywhere, but must be home by dawn',
      half: 'It is easier to visit people one knows',
      is: 'Only minds that sleep can be reached, and only near ones, or ones that were near for years',
    },
    price: {
      first: 'Sleep is free',
      half: 'A sleeper must rest a day for each night of work',
      is: 'Work is not rest. The sleeper pays with sleep that is never made up, and those who are listened to wake up tired and do not know why',
    },
    fail: {
      first: 'Something followed them home',
      half: 'They were woken too quickly',
      is: 'Two who dream together for long can no longer say which of the memories are their own',
    },
    holds: {
      sleep: 'Falling asleep on purpose, and staying a little awake in it, is the whole art',
      brew: 'A brew of {plant} holds a person at the edge of sleep',
      ink: 'A mark on the hand is looked for in the dream, and so one knows that it is one',
      words: 'The same words each evening are a door, because the mind learns to expect it',
    },
    does: {
      see: 'What a sleeping guard saw during the day is seen by the one who listens',
      mind: 'An idea spoken into a dream is taken for one’s own in the morning',
      heal: 'Grief and old fear are gone through again, with company',
      luck: 'What many people half know and nobody says comes together in one dream',
    },
    toll: { unrest: 0.04, births: 0.03 },
    cost: 'sleep, also that of others',
    wrong: 'The whole town dreamed the same dream and did not wake for eleven days',
  },
  light: {
    word: 'starlight',
    sign: 'star',
    from: s => 0.3 + 0.4 * s.hot * (1 - s.trees) + 0.35 * s.clever,
    seen: 'It is done at night under a clear sky, and the stars seem dimmer from there',
    noticed: 'left a bowl of dark water out under the stars, and it was still shining at noon',
    draws: 'ground',
    what: {
      first: 'The stars are lamps in the house of {god}, and oil drips from them',
      half: 'Each star has a power of its own, such as love or toothache',
      is: 'Starlight is old and has come a long way, and has not lost anything on the road. Where the ground hums it can be stopped, and kept, and let go again',
    },
    limit: {
      first: 'It obeys those born under the right star',
      half: 'It is strongest at midsummer, when there is most light',
      is: 'It needs a dark clear sky. A year of cloud is a year without, and lamps nearby spoil it. It is strongest in the long nights',
    },
    price: {
      first: 'Light has no weight and costs nothing',
      half: 'The eyes suffer, and rest helps',
      is: 'The eyes pay. Colours go first. All great masters are blind, and most call it wisdom',
    },
    fail: {
      first: 'A star was looked at that did not like it',
      half: 'The mirror was dirty',
      is: 'Kept light wants to be let go. What a mirror has gathered in a year can leave it in one blink',
    },
    holds: {
      glass: 'Lenses and mirrors gather it from a wide sky onto one point',
      circle: 'A ring of dark pools, each a little lower than the last, collects it like rain',
      runes: 'Signs filled with silver keep it until they are read aloud',
      engines: 'A slow clock turns the mirrors after the stars all night',
    },
    does: {
      see: 'Light keeps the picture of what it last touched, and can be read',
      light: 'Let go slowly, it is a lamp that needs no oil',
      fire: 'Let go all at once on one point, it burns through a shield',
      luck: 'Years of watching the sky teach what the weather will do, and people call this luck',
    },
    toll: { learn: 0.06 },
    cost: 'eyesight',
    wrong: 'For one blink the night was white. Everybody who had been looking up needed to be led home',
  },
  beasts: {
    word: 'a bond with beasts',
    sign: 'wolf',
    from: s => 1.0 * s.beasts,
    seen: 'An animal and a person stop at the same moment, and look the same way',
    noticed: 'shared a cave with a {beast} for one winter, and knew in spring where it was without looking',
    draws: 'people',
    what: {
      first: 'The first {beast} made a promise to the first people',
      half: 'Some people were animals once and still know the way back',
      is: 'A mind can lean on another mind that is simpler and stronger. Both hold the same strength together, as two people hold a table',
    },
    limit: {
      first: 'Only a hunter who has never missed is accepted',
      half: 'One animal for one person, for life',
      is: 'It works with one that is known since it was young. It reaches as far as the two can bear to be apart',
    },
    price: {
      first: 'The animal is fed, and that is fair',
      half: 'When one is ill, so is the other',
      is: 'They grow alike. The animal lives longer than it should, and is sad about it. The person forgets words, and does not miss them',
    },
    fail: {
      first: 'The animal was jealous',
      half: 'They were kept apart too long',
      is: 'If one of them dies suddenly, the other goes on holding, and there is nobody at the other end',
    },
    holds: {
      hands: 'It grows from years of being touched, and there is no quicker way',
      song: 'Both know the tune, and it says where they are',
      ink: 'The same mark on both is a promise, and people keep promises they can see',
      sleep: 'They sleep side by side until they dream the same',
    },
    does: {
      see: 'What the animal sees, the other one knows',
      heal: 'The strength of the larger one carries the smaller one through a fever',
      ward: 'The herd stands around the town, and it is not a herd one walks through',
      fire: 'With some beasts what is shared is not only strength',
      move: 'What ten oxen can pull, one person pulls',
    },
    toll: { learn: 0.08 },
    cost: 'words, one after another',
    wrong: 'The herd went mad with grief, and its people with it, and they ran in the same direction',
  },
} satisfies Record<string, Source>;
export type SourceKey = keyof typeof SOURCES;
export const SOURCE_KEYS = Object.keys(SOURCES) as SourceKey[];
