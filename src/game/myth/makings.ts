// The ways a world can be made, as tellers tell it. Each takes the country and the family of gods and says what happened.
// A line is a plain sentence, and may have a tail for tellers who are dry, dark or gentle. Grave tellers leave the tail off.
import type { Deity } from './family';
import type { Making, Tone } from '../../sim/mythsettings';
import type { Feature, Place } from './place';

/** Everything a teller knows. */
export interface Teller {
  p: Place;
  gods: Deity[];
  /** The maker, and the one who had to be there too. */ a: Deity;
  b: Deity;
  tone: Tone;
  /** Always picks the same thing for the same story. */ pick: <T>(all: readonly T[], k: number) => T;
}
export interface Line {
  s: string;
  dry?: string;
  dark?: string;
  gentle?: string;
}
const L = (s: string, dry = '', dark = '', gentle = ''): Line => ({ s, dry, dark, gentle });

/** What the country is called in a story. The largest thing in it stands for the rest. */
export const LAND: Record<Feature, string> = {
  river: 'the river',
  sea: 'the shore',
  mountain: 'the mountains',
  volcano: 'the burning mountain',
  desert: 'the sand',
  forest: 'the great wood',
  jungle: 'the wet forest',
  grass: 'the open plain',
  marsh: 'the reeds',
  ice: 'the ice',
  moon: 'the moon',
  moons: 'the moons',
  dark: 'the dark sky',
  suns: 'the suns',
};
const SKY: Feature[] = ['moon', 'moons', 'dark', 'suns'];
export const lands = (p: Place) => p.has.filter(f => !SKY.includes(f));
export const heart = (p: Place): string => LAND[lands(p)[0] ?? 'grass'];
const second = (p: Place): string => LAND[lands(p)[1] ?? lands(p)[0] ?? 'grass'];
const she = (d: Deity) => (d.she ? 'she' : 'he');
const her = (d: Deity) => (d.she ? 'her' : 'his');
const her1 = (d: Deity) => (d.she ? 'her' : 'him');
const small = (t: Teller) =>
  t.pick([...t.p.beasts.small, ...t.p.beasts.all, 'small animal nobody has seen since'], 31);
const big = (t: Teller) => t.pick([...t.p.beasts.big, ...t.p.beasts.all, 'beast with no name'], 32);
const bird = (t: Teller) => t.pick([...t.p.beasts.bird, ...t.p.beasts.small, 'wind'], 33);

/** What was there before anything was. */
export const BEFORE: { needs?: Feature[]; s: string }[] = [
  { needs: ['sea'], s: 'salt water, with nobody to complain about it' },
  { needs: ['sea'], s: 'one long wave' },
  { needs: ['sea', 'marsh'], s: 'fog, and something breathing in it' },
  { needs: ['river', 'marsh'], s: 'mud, and it was patient' },
  { needs: ['ice'], s: 'ice, and under it more ice' },
  { needs: ['ice', 'dark'], s: 'a night with no edges' },
  { needs: ['forest'], s: 'green silence' },
  { needs: ['forest', 'jungle'], s: 'a root, going down' },
  { needs: ['jungle'], s: 'rain that had not found a place to land' },
  { needs: ['grass'], s: 'wind with nothing to push' },
  { needs: ['grass'], s: 'a sky lying flat on the ground' },
  { needs: ['desert'], s: 'light, and far too much of it' },
  { needs: ['desert', 'suns'], s: 'heat, looking for something to be the heat of' },
  { needs: ['mountain'], s: 'stone, thinking' },
  { needs: ['mountain'], s: 'a great fall with no bottom to it' },
  { needs: ['volcano'], s: 'fire, burning for its own reasons' },
  { needs: ['dark'], s: 'dark, and it was full' },
  { s: 'nothing, and it was very quiet' },
  { s: 'a sound too low to hear' },
  { s: 'everything at once, in no order' },
];

/** What a dead body turns into. Only what can be seen from the door is mentioned. */
const PARTS: [Feature, string][] = [
  ['river', 'the blood ran out as the river'],
  ['sea', 'the sweat ran down and became the sea'],
  ['mountain', 'the ribs became the mountains'],
  ['forest', 'the hair took root and is the forest'],
  ['jungle', 'the breath is still coming out of the wet forest'],
  ['grass', 'the skin was pegged out to dry and became the plain'],
  ['desert', 'the bones were ground up and blew away as sand'],
  ['marsh', 'the soft parts are the marsh'],
  ['ice', 'the teeth lie in the cold country and are called ice'],
  ['volcano', 'the temper went into the mountain, and is still there'],
  ['moon', 'one eye was thrown up into the night and is the moon'],
  ['moons', 'the eyes were thrown up into the night and are the moons'],
];
export const MAKE: Record<Making, (t: Teller) => Line[]> = {
  body: t => {
    const parts = PARTS.filter(x => t.p.has.includes(x[0]))
      .slice(0, 3)
      .map(x => x[1]);
    return [
      L(
        `In it lived the First ${t.pick(['Giant', 'Mother', 'Beast'], 40)}, who was as big as there was. ${t.a.name} killed it${t.b === t.a ? '' : `, and ${t.b.name} held the legs`}`,
        '. Accounts differ about whether it had done anything',
        '. It asked why, and nobody has answered',
        '. It had asked them to, being tired',
      ),
      L(`Then ${parts.join(', ') || 'the body became the ground'}`),
    ];
  },
  dive: t => [
    L(
      `${t.a.name} wanted somewhere to stand. ${t.pick(['Three', 'Four', 'Seven'], 41)} animals dived for it and did not come up. The last was ${an(small(t))}, and it came up dead with a pinch of mud in its fist`,
      '. Nobody remembers its name, only that it was small',
      '. Nobody thanked it',
      ', and it was given back its breath first of all',
    ),
    L(
      `${t.a.name} spread the mud thin with ${her(t.a)} thumb. That is ${heart(t.p)}. Where the thumb pressed too hard is ${second(t.p)}`,
    ),
  ],
  quarrel: t => [
    L(
      `${t.a.name} and ${t.b.name} both wanted it. They fought from one end of it to the other`,
      ', and neither of them can now say what the first word was',
      ', and what we live on is what they broke',
      ', until they were too tired to be angry',
    ),
    L(`${cap(heart(t.p))} is where the first blow landed. ${cap(second(t.p))} is where they both sat down`),
  ],
  word: t => [
    L(
      `${t.a.name} was alone with it for longer than there are numbers, and then said one word. The word was ${heart(t.p)}`,
      `. ${cap(she(t.a))} has been explaining it ever since`,
      '. There was a second word, and we are not to ask about it',
      ', and it answered',
    ),
    L(`Everything else is that word, said worse`, '', ', by those who came after', '. That is all right'),
  ],
  weave: t => [
    L(
      `${t.a.name} wove it. The long threads are the ${t.p.has.includes('river') ? 'rivers' : 'roads'}, the cross threads are the days`,
      ', and one of them was dropped, which is why there is never enough time',
      ', and someone is pulling at the end of it',
      ', and there was a colour for everybody',
    ),
    L(`At ${heart(t.p)} ${she(t.a)} ran out of thread`),
  ],
  egg: t => [
    L(
      `In the middle of it lay an egg, and nobody had laid it. ${t.a.name} sat on it for ${t.pick(['nine', 'a hundred', 'eleven'], 42)} ages`,
      `. ${cap(she(t.a))} was not asked`,
      '. Something else was listening on the other side of the shell',
      ', and sang to it',
    ),
    L(
      `The top half is the sky. The bottom half is ${heart(t.p)}. The crack between them is where the light gets in, and also the wind`,
    ),
  ],
  theft: t => [
    L(
      `The world was made by someone else, for someone else. ${t.a.name} stole it${t.b === t.a ? '' : ` while ${t.b.name} kept watch`}, and carried it here under ${her(t.a)} coat`,
      '. Some of it was dropped on the way, and that is why it does not quite fit',
      '. The owner is still looking',
      ', because it was not being looked after',
    ),
    L(`In the left pocket was ${heart(t.p)}. In the right one, the one with the holes, was ${second(t.p)}`),
  ],
  dream: t => [
    L(
      `Nothing was ever made. ${t.a.name} is asleep, and ${heart(t.p)} is the part of the dream that comes back most often`,
      '. This is why temples ask you to take off your shoes',
      '. Do not shout',
      '. By all accounts it is a good dream',
    ),
  ],
  mistake: t => [
    L(
      `${t.a.name} was making something else. Nobody knows what, but it was not this`,
      `. The world is what ran over the side, and ${she(t.a)} has decided to say it was on purpose`,
      `. ${cap(she(t.a))} has not forgiven it for coming out wrong`,
      `. When ${she(t.a)} saw it ${she(t.a)} laughed, and kept it`,
    ),
    L(`You can still see it in ${heart(t.p)}, which has no reason to be there`),
  ],
  trade: t => [
    L(
      `The world belonged to ${t.b === t.a ? 'the dark' : t.b.name}, who had no use for it. ${t.a.name} gave ${t.b === t.a ? 'one eye' : her(t.a) + ' shadow'} for it`,
      ', and was told afterwards that the usual price was half of that',
      ', and the rest is owed, and we are the rest',
      ', and has never been sorry',
    ),
    L(`They threw in ${heart(t.p)} to close the bargain`),
  ],
  hunt: t => [
    L(
      `${t.a.name} was hunting ${an(big(t))} that was larger than the night. It ran for a year, and wherever it ran there had to be ground`,
      '. It is thought to be ahead still',
      '. It is behind us now',
      `. In the end ${she(t.a)} let it go`,
    ),
    L(
      `${cap(heart(t.p))} is where it turned to look back. ${cap(second(t.p))} is where it lay down to drink`,
    ),
  ],
  clay: t => [
    L(
      `${t.a.name} made it by hand, turning it slowly. The marks of the fingers are the valleys`,
      '. It leans a little',
      '. It has been in the fire once, and will be again',
      `, and ${she(t.a)} breathed on it to dry it`,
    ),
    L(`What was left on the table was swept together, and that is ${heart(t.p)}`),
  ],
  song: t => [
    L(
      `${t.a.name} sang it. ${t.b === t.a ? 'The echo' : t.b.name} joined in at the second verse, not quite in tune, and that is where the ${t.p.has.includes('mountain') ? 'mountains' : 'hills'} come from`,
      '',
      '. When the song ends, so does everything in it',
      ', and it is better for it',
    ),
    L(`The low note is ${heart(t.p)}. If you put an ear to the ground it has not stopped`),
  ],
  birth: t => [
    L(
      `${t.a.name} gave birth to ${heart(t.p)} first, then to the animals in order of size, and to people last of all`,
      `, when ${she(t.a)} was tired`,
      ', and has not looked at them since',
      ', because the last is held the longest',
    ),
  ],
  seed: t => [
    L(
      `${cap(an(bird(t)))} dropped a seed into it. ${t.a.name} stood over the seed and kept the ${t.p.has.includes('desert') ? 'sun' : 'frost'} off`,
      `, having nothing else to do`,
      ', and watered it with something that was not water',
      ', for as long as it took',
    ),
    L(`It came up as ${an(t.p.tree)}. ${cap(heart(t.p))} is one leaf. There are said to be others`),
  ],
  walk: t => [
    L(
      `${t.a.name} walked through it on the way to somewhere else. The ground formed so that there would be something under ${her(t.a)} feet`,
      `. ${cap(she(t.a))} has not been told that anyone lives here`,
      `. ${cap(she(t.a))} is coming back the same way`,
      `, and ${she(t.a)} looked back once, and that was the first morning`,
    ),
    L(`${cap(heart(t.p))} is a footprint`),
  ],
  cook: t => [
    L(
      `${t.a.name} was hungry and put everything into one pot. ${cap(heart(t.p))} is what stuck to the bottom. ${cap(second(t.p))} is what boiled over`,
      '. Nobody has ever got the recipe',
      '. It is not finished, and we are in it',
      ', and there was enough for everybody',
    ),
  ],
  wager: t => [
    L(
      `${t.a.name} bet ${t.b === t.a ? 'the dark' : t.b.name} that something could be made out of it. They gave it ${t.pick(['six days', 'one night', 'a year and a day'], 43)}`,
      `. The seventh was spent hiding the mistakes`,
      `. The bet has not been settled, and we are what is on the table`,
      `. ${t.b === t.a ? 'The dark' : t.b.name} was glad to lose`,
    ),
    L(`First came ${heart(t.p)}, to win. Then came ${second(t.p)}, to show off`),
  ],
};
/** Why a thing in the land or the sky is the way it is. `g` is whoever looks after it, if anyone does. */
export const WHY: Partial<Record<Feature, (t: Teller, g: string) => Line[]>> = {
  sea: (t, g) => [
    L(
      `The sea is salt because ${g} wept into it`,
      '. Nobody asks about what, twice',
      ', and has not finished',
      ', once, for joy',
    ),
    L(`The tide goes out because ${g} is breathing in`, '', '. One day the breath will be held'),
    L(
      `The sea has never settled since ${g} dropped ${an(small(t))} in it and went in after it`,
      '. Neither has been seen since',
    ),
    L(
      `Waves come one at a time because ${g} is counting`,
      ', and loses count at the seventh',
      '. The number is kept from us',
    ),
  ],
  river: (t, g) => [
    L(`The river bends because ${g} was drunk when it was dug`, '. It is considered rude to straighten it'),
    L(
      `The river is ${g} looking for something that was lost upstream`,
      '',
      '. It is taking the banks with it to be sure',
    ),
    L(`${g} chased ${an(big(t))} down from the hills, and the river is the track of it`, ', still wet'),
    L(
      `The river floods when ${g} remembers what was promised`,
      '. Nobody else remembers',
      ', and it was a great deal',
    ),
  ],
  mountain: (t, g) => [
    L(
      `The mountains${t.p.way.mountain ? ` to the ${t.p.way.mountain}` : ''} were put there by ${g} to keep something out`,
      '. Or in. The priests are divided',
      '. It is getting older, but so are they',
    ),
    L(
      `${g} was carrying stones for a house and heard some bad news`,
      '. The house was never built, and the stones are the mountains',
    ),
    L(
      `The mountains are the backs of the ${many(big(t))} that were told by ${g} to lie down until called`,
      '. They have been very good about it',
      '. They have stopped sleeping',
    ),
    L(`The highest mountain is as tall as it is because ${g} and a neighbour both wanted the last word`),
  ],
  volcano: (_, g) => [
    L(
      `The burning mountain is the chimney of ${g}`,
      ', and it is best not to be at home when dinner is being made',
      ', and we live on the roof',
    ),
    L(`${g} keeps a grudge inside the burning mountain, where it will stay warm`),
  ],
  forest: (t, g) => [
    L(
      `Trees stand still because ${g} told them to wait`,
      '. They have been told nothing since',
      '. At night they practise',
      `. The ${t.p.tree} still listens for the word`,
    ),
    L(
      `The wood began as the walking stick of ${g}, who put it down to argue with ${an(bird(t))}`,
      '. The argument was lost, and so was the stick',
    ),
    L(
      `The ${t.p.tree} loses its leaves because ${g} asked for them back`,
      ', and gives new ones each year on the same terms',
    ),
    L(`No path through the wood is straight, because ${g} once met somebody on a straight one`),
  ],
  jungle: (t, g) => [
    L(
      `Everything in the wet forest shouts because ${g} is a little deaf`,
      '',
      ', and does not like to be reminded',
    ),
    L(
      `The wet forest was a garden until ${g} turned round to scold ${an(small(t))}`,
      '. It took a moment, and that was enough',
    ),
    L(`It rains there every day because ${g} forgot which day was asked for`),
  ],
  grass: (t, g) => [
    L(`The plain is flat because ${g} slept on it`, ', and did not make the bed'),
    L(
      `${g} raced ${an(big(t))} for the right to be first in the prayers. The plain is where they ran`,
      '. The result is disputed by the other side',
    ),
    L(`The grass bends one way because ${g} is always leaving`, '', '. It will bend the other way once'),
    L(`${g} meant to put something on the plain and was called away`),
  ],
  desert: (t, g) => [
    L(
      `The sand was a green country until somebody there was rude to ${g}`,
      '. Travellers are told what was said, so that they do not say it',
    ),
    L(`${g} poured out the days nobody had used, and they are the sand`),
    L(`There is one well in the sand, because ${g} spilled a cup there and was ashamed of it`),
    L(`The sand is what ${g} brushed off after making everything else`, ', and is slowly getting back in'),
    L(
      `${cap(an(small(t)))} asked ${g} for a place where nobody would trouble it`,
      ', and has had second thoughts',
    ),
  ],
  marsh: (t, g) => [
    L(`The reeds whisper because they saw what ${g} hid there`, '', '. Do not dig'),
    L(`The marsh is neither land nor water because ${g} promised it to two people`),
  ],
  ice: (t, g) => [
    L(`The cold comes from an open door that ${g} never learned to shut`, '', '. Something keeps opening it'),
    L(`${g} went to the cold country to be alone, and froze the way behind`, '. The letters pile up'),
    L(`Winter is a debt. ${cap(g)} borrowed a summer from it once`, ', and a ' + small(t) + ' stood surety'),
  ],
  moon: (t, g) => [
    L(`The moon grows thin because ${g} eats from it, and grows round because ${g} is sorry`),
    L(
      `The moon is a lamp ${g} carries to look for the sun`,
      '. They have met a few times, and it went dark at noon',
    ),
    L(`The marks on the moon are ${an(small(t))} that ${g} threw there`, ' for asking why'),
  ],
  moons: (t, g) => [
    L(
      `There are ${t.p.moons.length} moons because ${g} could not choose`,
      `. ${t.p.moons[0]} knows it was first`,
      '. There used to be one more',
    ),
    L(`${t.p.moons[0]} runs from ${t.p.moons[1]} because of something ${g} said to one about the other`),
  ],
  dark: (_, g) => [
    L(
      `No moon has ever been up there. ${cap(g)} was going to make one and fell asleep`,
      '',
      '. Something else has the place',
    ),
  ],
  suns: (_, g) => [
    L(
      `There is more than one sun because ${g} was afraid of the dark`,
      '. It is not a thing to mention at a festival',
    ),
    L(`The suns are the eyes of ${g}, who has never blinked at the same time with both`),
  ],
};
/** What people are made of, and why they do not last. */
export const PEOPLE: ((t: Teller) => Line)[] = [
  t => L(`People were made from ${t.p.grain} and spit`, ', which is why they rise when it is warm'),
  t => L(`People were cut from ${an(t.p.tree)}. The old ones are bark and the young ones bend`),
  t =>
    L(
      `People were made from what the ${many(bird(t))} would not eat`,
      ', and have been trying to live it down',
    ),
  () =>
    L(`People were made last, from dust and what was left of the light`, '. There was not much light left'),
  t =>
    L(
      `${t.b.name} made people while ${t.a.name} was not looking`,
      `. ${t.a.name} has since looked`,
      ', and hid the reason in them',
    ),
  t =>
    L(
      `People climbed out of a hole in ${heart(t.p)}`,
      ', and the last one out did not close it',
      '. Something was behind them',
    ),
  t => L(`People are what ${an(big(t))} dreams when it is hungry`, ', and that is why nobody wakes one'),
  t =>
    L(
      `People were ${t.pick(['birds', 'fish', 'stones'], 44)} who asked too many questions`,
      ', and this was the answer',
    ),
];
export const DEATH: ((t: Teller) => Line)[] = [
  t =>
    L(
      `They were going to live for ever. ${cap(an(small(t)))} was sent with the news and stopped on the way`,
      ' to eat',
      '. It was paid to stop',
    ),
  t =>
    L(
      `They die because ${t.b.name} asked for them back`,
      '',
      ', one at a time, so as to enjoy it',
      ', so that they would not be lost',
    ),
  () =>
    L(`They die because the first of them was asked to choose between a stone and a fruit, and was hungry`),
  () => L(`They die so that there is room`, '. This was explained, and nobody liked it'),
  t => L(`They die because ${t.a.name} fell asleep while counting them, and wakes up and starts again`),
  () =>
    L(
      `At first they shed their skins like snakes. A child did not know its grandmother, and cried, and she put the old one back on`,
    ),
  t => L(`Death was kept in a jar until somebody at ${heart(t.p)} wanted to know what was in the jar`),
];
export const END: ((t: Teller) => Line)[] = [
  t => L(`At the end ${t.a.name} will come back for ${her(t.a)} things`, '. We are asked to have them ready'),
  t => L(`At the end ${heart(t.p)} will get up and go home`, ', and it will turn out that it had one'),
  t =>
    L(
      `At the end ${t.b.name} will ask one question. The answer is known to three priests`,
      ', who do not agree',
    ),
  () =>
    L(
      `There is no end. It only goes round`,
      ', and some people have the feeling they have heard this before',
    ),
  t =>
    L(
      `At the end the ${many(big(t))} will speak`,
      ', and it will mostly be complaints',
      ', and we will have to listen',
    ),
  () => L(`It will be put out like a lamp, by somebody who thinks everyone has gone to bed`),
  t =>
    L(
      `At the end all the ${t.p.grain} will be ripe at once`,
      ', and there will be nobody to cut it',
      ', and we will be too',
    ),
  t => L(`It ends when nobody is left who can say ${t.a.name}`, '. Say it from time to time'),
];
/** What passed between two gods of the family, by how they are related. */
export const FAMILY: Partial<Record<Deity['tie'], (t: Teller, d: Deity, thing: string) => Line[]>> = {
  rival: (t, d, thing) => [
    L(
      `${d.name} wants ${thing} back from ${t.a.name}, and every ${t.pick(['winter', 'war', 'bad harvest'], 45)} is another attempt`,
    ),
    L(`${t.a.name} and ${d.name} have not spoken since. When it thunders, they are not speaking loudly`),
    L(
      `${d.name} did half of the work and is not mentioned in the prayers`,
      '. This is a prayer, so it has been left out here too',
      '. It is not wise to leave it at that',
    ),
  ],
  mate: (t, d, thing) => [
    L(
      `${d.name} is married to ${t.a.name}. They live at opposite ends of the sky and meet when it cannot be avoided`,
      '. These are the holidays',
    ),
    L(
      `${t.a.name} gave ${d.name} ${thing} as a wedding present, and has asked to borrow it every year since`,
    ),
    L(
      `${d.name} married ${t.a.name} for ${thing}`,
      '. Both of them say so, fondly',
      ', and has it now',
      ', and stayed for the company',
    ),
    L(`${d.name} came as ${an(small(t))} to look ${t.a.name} over, and was seen through at once, and stayed`),
  ],
  sibling: (t, d, thing) => [
    L(
      `${d.name}, who came out of the dark a moment after ${t.a.name}, was given ${thing} and told it was half`,
    ),
    L(`${d.name} is the elder by one breath, and has mentioned it ever since`),
    L(`${t.a.name} and ${d.name} shared everything but ${thing}`, '. That is the part people remember'),
  ],
  child: (t, d, thing) => [
    L(`${d.name} asked for ${thing} as a child and was given it to be quiet`, '. It did not help'),
    L(`${d.name} stole ${thing} and was forgiven, which was worse`),
    L(`${d.name} was born holding ${thing} and has never been seen to put it down`),
    L(`${d.name} was brought up by ${many(bird(t))}, and it shows`, ''),
    L(`${d.name} is loved best and trusted least`, `. Hence only ${thing}`),
    L(`${d.name} won ${thing} from ${t.a.name} at a game that is no longer played`),
  ],
  servant: (t, d, thing) => [
    L(`${d.name} carries the messages of ${t.a.name}, and has been known to improve them`),
    L(`${d.name} keeps ${thing} for ${t.a.name}, and keeps count`),
    L(
      `${d.name} was a person once, and answered a question nobody else would`,
      '. The work has not been light',
    ),
  ],
  elder: (t, d, thing) => [
    L(`${d.name} was here before and is still invited to things. They let ${her1(d)} look after ${thing}`),
    L(`${d.name} is older than ${t.a.name} and remembers it differently`),
  ],
  stranger: (t, d, thing) => [
    L(
      `${d.name} came from somewhere else with ${thing}, and nobody has dared to ask when ${d.she ? 'she' : 'he'} is leaving`,
    ),
    L(`${d.name} was washed up with ${thing} and no memory of the owner`, ''),
    L(`${d.name} belongs to the neighbours, and is prayed to here in a low voice`),
    L(`${t.a.name} lost a bet, and that is how ${d.name} came to have ${thing}`),
  ],
};
const an = (s: string) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;
const ODD_PLURALS: Record<string, string> = { wolf: 'wolves', mouse: 'mice', goose: 'geese', ox: 'oxen' };
/** More than one of an animal, going by the last word of its name. */
function many(name: string): string {
  // The beasts a teller makes up carry a description after the noun.
  const [, noun, rest = ''] = /^(.*?)( (?:with|nobody) .*)?$/.exec(name)!;
  const last = noun.slice(noun.lastIndexOf(' ') + 1);
  const start = noun.slice(0, noun.length - last.length);
  if (ODD_PLURALS[last]) return start + ODD_PLURALS[last] + rest;
  if (/(deer|sheep|fish|bison|elk|moose)$/.test(last)) return noun + rest;
  if (/(s|x|sh|ch)$/.test(last)) return `${noun}es${rest}`;
  if (/[^aeiou]y$/.test(last)) return `${noun.slice(0, -1)}ies${rest}`;
  return `${noun}s${rest}`;
}
function cap(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
export { cap };
