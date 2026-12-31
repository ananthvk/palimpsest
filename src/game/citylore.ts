// The stories a city tells about itself. Each one grows from something that really happened there: a sack, a sickness, a
// buried town, a change of faith. `truth` is that event, read off the records. `said` is what people have made of it since,
// so it is always told as something people say. The older the event, the further the story has walked from it.
import { heads } from '../sim/amounts';
import { the } from '../sim/core';
import { disk } from '../sim/land';
import { personName } from '../sim/language';
import { hash, pick, rnd } from '../sim/rng';
import { local } from '../sim/nature';
import { TECHS } from '../sim/tech';
import { weave } from './weave';
import type { City, World } from '../sim/types';

/** Where on the plan a story lives. The window finds the exact spot, see places.ts. */
export interface Spot {
  at:
    | 'market'
    | 'temple'
    | 'palace'
    | 'harbour'
    | 'river'
    | 'wall'
    | 'gate'
    | 'oldest'
    | 'edge'
    | 'home'
    | 'works'
    | 'wonder'
    | 'scar';
  /** Of which great work. */ name?: string;
  /** Or of which fire. */ y?: number;
  /** Two stories of one kind go to two places. */ salt: number;
}
export interface Tale {
  id: string;
  title: string;
  said: string;
  truth: string;
  /** The year it grew from. */ y: number;
  spot: Spot;
}
/** How the telling works. Numbers a world could set for itself. */
export const TELLING = {
  /** Stories a city keeps: this many, and more for each root of its size. */ least: 3,
  perSize: 0.55,
  most: 12,
  /** Years until a memory becomes hearsay, and hearsay becomes legend. */ hearsay: 45,
  legend: 170,
  /** The share of stories put together from parts, see weave.ts. */ woven: 0.62,
};
type Kind =
  | 'founding'
  | 'buried'
  | 'sack'
  | 'star'
  | 'sickness'
  | 'work'
  | 'lostwork'
  | 'lair'
  | 'slain'
  | 'faith'
  | 'name'
  | 'seat'
  | 'siege'
  | 'person'
  | 'tool'
  | 'river'
  | 'mana';
interface Seed {
  kind: Kind;
  y: number;
  /** How badly people want to talk about it. */ weight: number;
  truth: string;
  spot: Omit<Spot, 'salt'>;
  /** A name the story may use: a foe, a god, a beast, a work. */ x?: string;
  /** What kind of thing x is. */ sort?: string;
}
/** Everything a line can lean on. */
interface Told {
  age: number;
  x: string;
  sort: string;
  city: string;
  who: string;
  girl: string;
  beast: string;
  pet: string;
  tree: string;
  grain: string;
  moon: string;
  wet: boolean;
  cold: boolean;
  dry: boolean;
  sea: boolean;
  night: string;
  trade: string;
  has: (tool: string) => boolean;
  any: <T>(a: T[]) => T;
}
type Line = (t: Told) => string;

/** Titles and bodies. A story takes one of each, then a custom, and sometimes a doubt. */
const BODIES: Record<Kind, { title: Line; body: Line }[]> = {
  founding: [
    {
      title: () => 'The first hearth',
      body: t =>
        `the first fire of ${t.city} never went out. It was carried from kitchen to kitchen, and one house in the old quarter still cooks on it. ${t.any(['Nobody will say which house', 'Four houses claim it', 'The family is said to be tired of soup'])}`,
    },
    {
      title: t => `Where the ${t.beast} lay down`,
      body: t =>
        `the founders could not agree on a place, so they followed ${an(t.beast)} for three days and built where it lay down. ${t.any(['It had only been tired', 'It got up again the next morning, but the houses were already begun', 'Some streets still follow the way it walked'])}`,
    },
    {
      title: () => 'The founder’s mistake',
      body: t =>
        `${t.who} paced out the first square with one leg shorter than the other, and that is why no table in the old quarter stands level`,
    },
    {
      title: () => 'The first stone',
      body: t =>
        `there is a stone under the market that ${t.who} asked everyone to keep dry. ${t.wet ? 'It has rained on it ever since' : 'No one remembers which stone, so they are careful with all of them'}`,
    },
  ],
  buried: [
    {
      title: () => `The people under the floor`,
      body: t =>
        `${t.x} never knew that it had been abandoned. On quiet nights the old town still opens its shops under the cellars, and you can hear someone ${t.any(['counting', 'sweeping', 'arguing about the price of fish', 'calling a child in'])}`,
    },
    {
      title: () => 'The second staircase',
      body: t =>
        `one cellar here has a staircase that goes down to a street of ${t.x}. A ${t.trade} went to look and came back ${t.any(['with a loaf that was still warm', 'an hour older than his sons', 'polite, and has been polite ever since'])}`,
    },
    {
      title: () => 'The old owners',
      body: t =>
        `every house here has two owners, one above and one below. If a cup falls and does not break, ${t.any(['the lower one caught it', 'it was not your cup', `someone from ${t.x} has the matching one`])}`,
    },
    {
      title: () => 'The deep well',
      body: t =>
        `the well was sunk through a bedroom of ${t.x}, and the bucket sometimes comes up ${t.any(['with a comb in it', 'already empty and wiped dry', 'with the water warm, as if someone had been washing'])}`,
    },
  ],
  sack: [
    {
      title: () => 'The night the bells rang',
      body: t =>
        `${t.any(['a bell is still heard here on the night of the burning, although there has been no tower since', 'a gong still sounds here on the night of the burning, although it was melted down for its metal', 'a dog still barks here on the night of the burning, although nobody keeps one on this street'])}. Those who count it say it is always one stroke short`,
    },
    {
      title: () => 'The soldier who stayed',
      body: t =>
        `one soldier of ${t.x} knocked on a door here to ask for water, and was still inside when his army left. ${t.any([`Half of this quarter has his ears`, `${t.girl}, who opened, told everyone he was a cousin`, 'He is said to have become the best baker on the street'])}`,
    },
    {
      title: () => 'The gold in the wall',
      body: t =>
        `a ${t.trade} bricked up his savings the day before ${t.x} came, and then could not find the wall. ${t.any(['Three houses have been pulled down looking for it', 'The family still taps on things when they visit', 'People here knock on a wall before they buy it'])}`,
    },
    {
      title: () => 'The black step',
      body: t =>
        `one doorstep here cannot be scrubbed white. ${t.girl} stood on it and would not move when ${t.x} came up the street, and ${t.any(['they walked around her', 'the fire walked around her', 'nobody agrees on what she said'])}`,
    },
    {
      title: () => 'The street that was not there',
      body: t =>
        `there was one more street here before the burning. On ${t.night} the lamplit end of it can be seen from the corner, and ${t.any(['people are carrying their furniture out', 'someone is always just closing a door', 'it smells of bread'])}`,
    },
  ],
  star: [
    {
      title: () => 'What is under the glass',
      body: t =>
        `the star that fell here was looking for somebody, and it has not left. ${t.any(['Snow does not lie on that ground', 'Clocks run a little fast there', 'Cats will not cross it, and cats know'])}`,
    },
    {
      title: () => 'The wish that landed',
      body: t =>
        `${t.girl} wished on a star and forgot to say which one. ${t.any(['Children here wish quietly, and only for small things', 'She lived to be very old, and very careful'])}`,
    },
  ],
  sickness: [
    {
      title: () => 'The grey lodger',
      body: t =>
        `the sickness took a room in this street, paid in advance, and never gave notice. ${t.any(['The house with the blue door is let every year but that one room', 'A place is laid for it at weddings, far from the bride', 'You must not ask how many live upstairs'])}`,
    },
    {
      title: () => 'The field of names',
      body: t =>
        `so many were buried here that the field learned their names, and ${t.dry ? 'the wind' : 'the grass'} says them on ${t.night}. If you hear your own, ${t.any(['say that you moved away', 'answer that you are busy', 'correct the spelling'])}`,
    },
    {
      title: t => `The ${t.pet} that would not eat`,
      body: t =>
        `${an(t.pet)} sat at one door for nine days, and the sickness could not get past it. ${t.any([`That is why there is always a bowl out in this street`, 'The house is still called lucky, and still smells of it'])}`,
    },
    {
      title: () => 'The ninth door',
      body: t =>
        `the sickness went from house to house and skipped every ninth door. ${t.any(['People here still count before they sign a lease', 'One street was renumbered in a single night', 'Nobody has ever agreed on where to start counting'])}`,
    },
  ],
  work: [
    {
      title: () => 'The builder’s shadow',
      body: t =>
        `the builders of the ${t.x} needed one shadow to mix into the mortar, and a ${t.trade} sold them his. ${t.any(['He was seen at noon for years after, looking at the ground', 'His family were paid for it every spring, and never said what for', 'At evening the building has one shadow more than it should'])}`,
    },
    {
      title: () => 'One stone short',
      body: t =>
        `there is one stone missing from the ${t.x}, and whoever finds the gap ${t.any(['must finish the building alone', 'will hear the builders put down their tools', 'may ask it one question, and it will answer with another'])}`,
    },
    {
      title: () => 'The count of steps',
      body: t =>
        `nobody has ever counted the steps of the ${t.x} twice and got the same number. ${t.any(['Lovers count together, and marry if they agree', 'The keeper says there are as many as you need', 'Apprentices are sent to try'])}`,
    },
  ],
  lostwork: [
    {
      title: t => `The ${t.x} is still there`,
      body: t =>
        `the ${t.x} was not lost, only put away. On ${t.night} it stands where it stood, and ${t.any(['swallows fly round something that is not there', 'people crossing the yard lower their voices without knowing why', 'the last keeper goes in to trim the lamps'])}`,
    },
    {
      title: () => 'Every house has a piece',
      body: t =>
        `there is a stone of the ${t.x} in every house of this quarter, and if all of them were brought back on one day ${t.any(['it would build itself', 'the city would have to apologise', 'half the houses would fall down, so nobody has tried'])}`,
    },
  ],
  lair: [
    {
      title: t => `The debt to ${t.x}`,
      body: t =>
        `a ${t.trade} once sold ${t.x} short weight, and it has been coming back to discuss it. ${t.any(['Merchants here add a little on top, just in case', 'The scale is kept in the temple now', 'It is the only customer who never got a discount'])}`,
    },
    {
      title: () => 'The empty saddle',
      body: t =>
        `${t.beast === '' ? 'a rider' : `${an(t.beast)} came`} back through this gate alone, washed and brushed, ${t.any(['with a list of names tied to it', 'and would never again go near a mirror', `and everyone knew ${t.x} had taken a liking to ${t.who}`])}`,
    },
    {
      title: () => 'What it does not like',
      body: t =>
        `${t.x} cannot pass a gate where someone is ${t.any(['laughing', 'counting out loud', 'singing badly'])}. ${t.any(['The guards take turns', 'The choir of this quarter is kept for that reason', 'It has made this a cheerful street, or a loud one'])}`,
    },
  ],
  slain: [
    {
      title: t => `The bones of ${t.x}`,
      body: t =>
        `not all of ${t.x} was buried. ${t.any([`One tooth went into the gate, and the hinge has complained ever since`, 'An inn near here is roofed with a wing, and is never cold', 'A rib was used for a boat, and the boat will not go near the hills'])}`,
    },
    {
      title: () => 'The one who really did it',
      body: t =>
        `it was not a ruler who ended ${t.x} but a ${t.trade} called ${t.girl}, who ${t.any(['asked it a riddle and went home for dinner', 'charged it rent', 'had lost her patience before she lost her way'])}. ${t.any(['She was paid to keep quiet, and told everyone', 'The court has never answered the question'])}`,
    },
  ],
  faith: [
    {
      title: () => 'The old god’s corner',
      body: t =>
        `when the temple changed hands, the old gods were given until morning to leave, and one of them ${t.any(['could not find its shoes', 'is still packing', 'took a job as a doorkeeper'])}. ${t.any(['Someone leaves bread for it', 'It is good with children, they say', 'The priests know, and step over it'])}`,
    },
    {
      title: t => `The day ${t.x} answered`,
      body: t =>
        `${t.girl} asked ${t.x} for a sign, and every ${t.any(['lamp', 'dog', 'jug of milk'])} in the street ${t.any(['turned to face her', 'went quiet at once', 'did the same thing twice'])}. ${t.any(['She had asked for a smaller one', 'She never asked again, and never needed to'])}`,
    },
    {
      title: () => 'Two prayers at one door',
      body: t =>
        `the oldest door of the temple hears only prayers in the old words. ${t.any([`The young pray at the front and the old at the side, and ${t.x} is said to find it funny`, 'People who need something badly learn the old words', 'The priests have oiled it, and it still creaks at them'])}`,
    },
  ],
  name: [
    {
      title: t => `Do not say ${t.x} here`,
      body: t =>
        `the city still turns round when it is called ${t.x}. Letters sent there arrive, ${t.any(['a little early', 'and nobody has ever met the postman', 'but only the sad ones'])}`,
    },
    {
      title: () => 'The clerk who forgot',
      body: t =>
        `a clerk went on writing ${t.x} on every paper for forty years, and in his books ${t.any(['nobody ever died', 'the taxes were always paid', 'the old king is still on the throne'])}. The books are lost, or in use`,
    },
  ],
  seat: [
    {
      title: () => 'The light in the high window',
      body: t =>
        `a lamp is lit in the seat of the ruler on ${t.night}, although the court ${t.any(['left long ago', 'packed every lamp'])}. ${t.any(['The caretaker says it is him, and he does not have a key', 'The petition of a poor man was never read, and somebody is reading it', 'If it is out, bad news is coming to someone richer than you'])}`,
    },
    {
      title: () => 'The throne nobody moved',
      body: t =>
        `the court took everything with it but one chair, because the chair ${t.any(['would not go through the door', 'said no', 'still had someone in it'])}`,
    },
  ],
  siege: [
    {
      title: () => 'The guard who was never relieved',
      body: t =>
        `one guard from the war against ${t.x} was never told that it had ended. ${t.any(['His step is heard on the wall, and the guards of today salute it', 'He asks for the password, and accepts any word said politely', 'Boots are left for him each winter, and they are worn by spring'])}`,
    },
    {
      title: () => 'The last loaf',
      body: t =>
        `in the war against ${t.x} the city was down to one loaf, and ${t.who} threw it over the wall to show that there was plenty. ${t.any([`The enemy ate it and went home`, 'Bakers here bake one loaf too many ever since', 'It is still the best joke in the city, and the hungriest'])}`,
    },
    {
      title: () => 'The painted army',
      body: t =>
        `there were not enough soldiers, so ${t.girl} painted some on the wall. ${t.any([`Scouts of ${t.x} counted them twice`, 'One of them is said to have blinked', 'In wet weather you can still see a row of boots'])}`,
    },
  ],
  person: [
    {
      title: t => `The window of ${t.x}`,
      body: t =>
        `${t.x} the ${t.sort} lived behind one of these windows and still argues with visitors. ${t.any(['The house has been let nine times and praised once', 'You must knock and disagree with something', 'Students leave their worst work on the sill for luck'])}`,
    },
    {
      title: t => `What ${t.x} said last`,
      body: t =>
        `the last words of ${t.x} the ${t.sort} were written on a wall here and painted over by mistake. ${t.any(['Every painter in the city claims to have read them', 'They are thought to be about the rent', 'The wall is repainted often, slowly, by people who are looking'])}`,
    },
  ],
  tool: [
    {
      title: t => `Who tried ${t.x} first`,
      body: t =>
        `the first one in ${t.city} to try ${t.x} did it on a bet, in this house, and ${t.any(['the neighbours called the guard', 'the door was found on another street', `it worked, and ${t.who} was so frightened that he never did it again`, 'nobody believed it until the bill came'])}`,
    },
  ],
  river: [
    {
      title: () => 'The one who lives in the bend',
      body: t =>
        `something old lives in the river where it bends, and it ${t.any(['collects hats', 'returns what is thrown in, but never to the same person', 'has never drowned anyone it was introduced to', 'was here first and says so in spring'])}`,
    },
    {
      title: () => 'The ferryman’s ninth child',
      body: t =>
        `a ferryman here had nine children and could only ever count eight on the water. ${t.any(['The ninth is the one who brings boats home in the fog', 'Boatmen say the number quietly before they cast off', 'Eight cups are set out on the bank each year, and nine come back wet'])}`,
    },
  ],
  mana: [
    {
      title: () => 'The humming house',
      body: t =>
        `one house here stands on a line and hums at night, in tune. ${t.any(['It changed key once, and there was a wedding', 'Musicians rent the room below and never write anything down', 'The tenants say you stop hearing it after a year, and that this is the worrying part'])}`,
    },
    {
      title: () => 'The lamp without oil',
      body: t =>
        `a lamp on this corner has burned without oil since anyone can remember. ${t.any(['It dims when somebody lies under it, so lawyers cross the road', 'Moths avoid it, and so do cats', 'A thief once took it, and it was back before he was'])}`,
    },
  ],
};
const CUSTOMS: { when?: (t: Told) => boolean; line: Line }[] = [
  { line: () => 'So nobody whistles here after dark' },
  { line: () => 'Children hold their breath when they pass' },
  { line: () => 'Brides walk around it, and grooms run' },
  { line: t => `People touch the wall and say the name of a ${t.trade}` },
  { line: () => 'Newcomers are told on their first night, and always at the same corner' },
  { line: () => 'Doors on this side are painted twice' },
  { when: t => t.has('farming'), line: () => 'Bakers leave the last loaf on the step' },
  { when: t => t.has('pottery'), line: () => 'A cup is broken here once a year, and nobody pays for it' },
  { when: t => t.wet, line: t => `On ${t.night} a small boat with a candle is set on the water` },
  { when: t => t.has('steam'), line: () => 'Engine drivers sound the whistle once and do not explain it' },
  { when: t => t.has('electric'), line: () => 'The street lamp on that corner has been replaced nine times' },
  {
    when: t => t.has('computers'),
    line: () => 'Maps on telephones leave this corner blank, which is only a fault, says the company',
  },
  { when: t => t.has('coinage'), line: () => 'A coin found here is spent the same day' },
];
const DOUBTS: Line[] = [
  () => 'The rent is lower on that side',
  t => `The ${t.trade} who tells this also sells lamps`,
  () => 'Three families say that it was their grandfather',
  () => 'In the next town they tell it about themselves',
  () => 'Asked directly, everyone knows someone who saw it',
  t => (t.age > 300 ? 'There are nine versions, and this is the short one' : 'It gets longer every winter'),
  () => 'The records say something else, and are duller',
];
const an = (s: string) => (s ? `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}` : 'a stray');
const TRADES: [string, string][] = [
  ['pottery', 'potter'],
  ['herding', 'tanner'],
  ['boats', 'boatman'],
  ['bronze', 'smith'],
  ['writing', 'scribe'],
  ['wheel', 'carter'],
  ['masonry', 'mason'],
  ['coinage', 'money changer'],
  ['printing', 'printer'],
  ['banking', 'banker'],
  ['railways', 'stoker'],
  ['electric', 'electrician'],
  ['computers', 'programmer'],
];
/** Tools strange enough to be talked about when they were new. */
const TALKED = [
  'printing',
  'gunpowder',
  'steam',
  'railways',
  'electric',
  'telegraph',
  'flight',
  'radio',
  'atom',
  'computers',
  'golem',
  'gates',
  'unquiet',
  'sight',
  'battle',
  'minds',
  'genes',
];

function seeds(w: World, c: City): Seed[] {
  const o: Seed[] = [];
  const a = c.annals;
  const end = c.dead || w.year;
  const i = c.cell;
  const by = c.founded;
  const add = (
    kind: Kind,
    y: number,
    weight: number,
    truth: string,
    at: Spot['at'],
    more: Partial<Seed> & { of?: Partial<Spot> } = {},
  ) => {
    const { of, ...rest } = more;
    o.push({ kind, y, weight, truth, spot: { at, ...of }, ...rest });
  };
  add('founding', by, 1.5, `${c.name} was founded in year ${by}.`, 'oldest');
  const old = c.over ? w.cities[c.over] : null;
  if (old) {
    add(
      'buried',
      old.dead,
      3,
      `${c.name} stands on ${old.name}, a town left empty in year ${old.dead}.`,
      'oldest',
      { x: old.name },
    );
  }
  for (const [y, share, how] of c.scars ?? []) {
    const star = how.includes('star');
    const foe = /^when (.+) (took|burned) the city$/.exec(how)?.[1];
    add(
      star ? 'star' : 'sack',
      y,
      1 + share * 2.5,
      `Part of the city was wrecked in year ${y}, ${how}.`,
      'scar',
      { x: foe ?? 'the enemy', of: { y } },
    );
  }
  for (let k = 0; k < (a?.sick.length ?? 0); k += 2) {
    const [f, t] = [a!.sick[k], a!.sick[k + 1]];
    add(
      'sickness',
      f,
      1 + (t - f) * 0.2,
      f === t
        ? `There was sickness in the city in year ${f}.`
        : `There was sickness in the city from year ${f} to ${t}.`,
      k % 4 ? 'home' : 'edge',
    );
  }
  for (const q of c.wonders) {
    const n = q.name.replace(/ of [^ ]+$/, '');
    if (q.gone) {
      add(
        'lostwork',
        q.gone,
        2.4,
        `The ${n} was raised in year ${q.y} and lost in year ${q.gone}${q.fate ? `, ${q.fate}` : ''}.`,
        'wonder',
        { x: n, of: { name: q.name } },
      );
    } else {
      add('work', q.y, 2, `The ${n} was raised in year ${q.y}.`, 'wonder', { x: n, of: { name: q.name } });
    }
  }
  const near = new Set<number>();
  disk(w, i, 9, j => near.add(j));
  for (const q of w.lairs ?? []) {
    if (!near.has(q.cell) || q.since > end) continue;
    const beast = w.m.nat?.beasts[q.beast]?.name.toLowerCase() ?? 'beast';
    const dead = q.dead >= 1 ? ` It has killed about ${heads(q.dead)} people.` : '';
    if (q.gone && q.by) {
      add(
        'slain',
        q.gone,
        2.6,
        `${q.name}, a ${beast} that lived near here from year ${q.since}, was killed in year ${q.gone} by ${q.by}.`,
        'gate',
        { x: q.name },
      );
    } else {
      add(
        'lair',
        q.since,
        2.8,
        `${q.name}, a ${beast}, ${q.gone ? `lived near here from year ${q.since} to ${q.gone}` : `has lived near here since year ${q.since}`}.${dead}`,
        'gate',
        { x: q.name },
      );
    }
  }
  for (let k = 2; k < (a?.rel.length ?? 0); k += 2) {
    const r = w.religions[a!.rel[k + 1]];
    const was = w.religions[a!.rel[k - 1]];
    if (!r || r.folk || !was) continue;
    add(
      'faith',
      a!.rel[k],
      1.7,
      `In year ${a!.rel[k]} most of the city went over from ${the(was.name)} to ${the(r.name)}.`,
      'temple',
      { x: r.god || r.name },
    );
  }
  for (const q of c.past) {
    add('name', q.y, 1.3, `The city was called ${q.name} until year ${q.y}.`, 'gate', { x: q.name });
  }
  const seat = a?.seat ?? [];
  for (let k = 0; k < seat.length; k += 2) {
    if (seat[k + 1] < end - 2 && seat[k + 1] - seat[k] > 12) {
      add('seat', seat[k + 1], 1.9, `This was a capital from year ${seat[k]} to ${seat[k + 1]}.`, 'palace');
    }
  }
  // Only the latest dozen wounds are kept, so an old war may have ended badly without a note of it.
  const kept = (c.scars ?? []).length > 11 ? c.scars![0][0] : 0;
  const lost = (f: number, t: number) =>
    f < kept || (a?.own ?? []).some((y, j) => j % 2 === 0 && j > 0 && y > f && y <= t + 1);
  const wars = a?.war ?? [];
  for (let k = 0; k < wars.length; k += 3) {
    const [f, t, id] = [wars[k], wars[k + 1], wars[k + 2]];
    if (t - f < 5 || lost(f, t) || (c.scars ?? []).some(s => s[0] >= f && s[0] <= t + 1)) continue;
    const x = w.wars[id];
    const own = a!.own.filter((_, j) => j % 2 === 0 && a!.own[j] <= f).length;
    const me = a!.own[own * 2 - 1];
    const foe = x && w.pol[(x.a.includes(me) ? x.d : x.a).find(q => q !== me) ?? 0];
    if (foe) {
      add(
        'siege',
        f,
        0.9 + Math.min(1, (t - f) * 0.06),
        `The realm was at war with ${the(foe.name)} from year ${f} to ${t}, and the city was never taken.`,
        'wall',
        { x: the(foe.name) },
      );
    }
  }
  for (const q of c.known) {
    // Some are known for a trade, and some for one thing they did.
    const deed = /^(who|wrote) /.exec(q.what)?.[1];
    const did = deed === 'wrote' ? `who ${q.what}` : q.what;
    add(
      'person',
      q.y,
      1.8,
      `${q.name}, ${deed ? did : `a ${q.what}`}, was known here in year ${q.y}.`,
      'home',
      {
        x: q.name,
        sort: deed === 'wrote' ? 'writer' : deed ? 'hero' : q.what,
      },
    );
  }
  for (let k = 0; k < (a?.tech.length ?? 0); k += 2) {
    const t = TECHS[a!.tech[k + 1]];
    if (t && TALKED.includes(t.key) && a!.tech[k] > by) {
      add(
        'tool',
        a!.tech[k],
        0.9,
        `${t.name} reached the city in year ${a!.tech[k]}.`,
        t.era >= 6 ? 'works' : 'home',
        { x: t.name.toLowerCase() },
      );
    }
  }
  if (w.m.flux[i] > 14) add('river', by, 0.8, 'The river was here before the city.', 'river');
  if ((w.m.mana?.[i] ?? 0) > 0.4) add('mana', by, 1.6, 'Mana runs strong under this ground.', 'home');
  return o.filter(s => s.y <= end);
}
const teller = (t: Told): string =>
  t.age < TELLING.hearsay
    ? t.any([
        'People who were there say that',
        `The ${t.trade} on the corner swears that`,
        'Those old enough to remember say that',
      ])
    : t.age < TELLING.legend
      ? t.any([
          'Grandmothers here say that',
          'The night watch says that',
          `Every ${t.trade} in the quarter will tell you that`,
        ])
      : t.any([
          'It is said that',
          'Everyone here knows that',
          'Children tell each other that',
          'Nobody remembers who said it first, but',
        ]);
const dot = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`);

function tell(w: World, c: City, s: Seed, k: number, used: Set<unknown>): Tale {
  const g = { rng: hash(w.cfg.seed ^ s.y, c.id * 31 + s.kind.length, hash(k, s.truth.length)) | 0 };
  // A city does not end two stories the same way, as long as there is another way to end them.
  const any = <T>(a: T[]) => {
    const left = a.filter(q => !used.has(q));
    const q = pick(g, left.length ? left : a);
    used.add(q);
    return q;
  };
  const known = new Set<string>();
  for (let j = 0; j < (c.annals?.tech.length ?? 0); j += 2) known.add(TECHS[c.annals!.tech[j + 1]]?.key);
  const has = (t: string) => known.has(t);
  const biome = w.m.biome[c.cell];
  const nat = w.m.nat;
  const moon = nat ? nat.moons[0]?.name : 'the moon';
  const wet = w.m.flux[c.cell] > 14 || !!w.m.coast[c.cell];
  const cold = biome === 3 || biome === 4;
  const dry = [7, 8, 9, 13].includes(biome);
  const word = (q: string) => local(w.m, q);
  const grown = (nat?.plants ?? []).filter(
    p => p.biomes.includes(biome) && (p.form === 'tree' || p.form === 'fir'),
  );
  const nights = [
    'the longest night of the year',
    'the night before the first market',
    ...(moon ? [`nights when ${moon} is full`] : ['nights without a star']),
    ...(wet ? ['nights of fog'] : []),
    ...(cold ? ['the night of the first snow'] : []),
    ...(dry ? ['nights when the hot wind blows'] : []),
  ];
  const t: Told = {
    age: (c.dead || w.year) - s.y,
    x: s.x ?? '',
    sort: s.sort ?? '',
    city: c.name,
    who: personName(g, w.langs, c.lang, false),
    girl: personName(g, w.langs, c.lang, true),
    beast: has('herding') || has('riding') ? word('horse') : word('wolf'),
    pet: word('wolf') === 'wolf' ? 'dog' : word('wolf'),
    tree: grown[0]?.name.toLowerCase() ?? word('oak'),
    grain: word('grain'),
    moon: moon ?? '',
    wet,
    cold,
    dry,
    sea: !!w.m.coast[c.cell],
    night: any(nights),
    trade: any(
      TRADES.filter(q => has(q[0]))
        .map(q => q[1])
        .concat('shepherd'),
    ),
    has,
    any,
  };
  // Some stories have a shape everybody knows. More of them are put together from what was left lying about.
  const yarn = rnd(g) < TELLING.woven ? weave(g, s.kind, s.spot.at, t.x, t.sort) : null;
  const shape = any(BODIES[s.kind]);
  const title = yarn?.title ?? shape.title(t);
  const parts = [`${teller(t)} ${yarn?.body ?? shape.body(t)}`];
  if (rnd(g) < (yarn ? 0.15 : 0.55)) parts.push(any(CUSTOMS.filter(q => !q.when || q.when(t))).line(t));
  if (rnd(g) < 0.5) parts.push(any(DOUBTS)(t));
  return {
    id: `${s.kind}${s.y}${s.x ?? ''}`,
    title,
    said: parts.map(dot).join(' '),
    truth: s.truth,
    y: s.y,
    spot: { ...s.spot, salt: hash(c.id, s.y, k) % 997 },
  };
}
/** The stories a city tells today. It keeps the best ones, and no more than two that grew from the same kind of thing. */
export function lore(w: World, c: City): Tale[] {
  const n = Math.min(TELLING.most, Math.round(TELLING.least + Math.sqrt(c.peak) * TELLING.perSize));
  const all = seeds(w, c)
    .map((s, k) => ({ s, k, v: s.weight * (0.45 + (hash(c.id, s.y, s.kind.length) % 1000) / 1000) }))
    .sort((a, b) => b.v - a.v || a.k - b.k);
  const used = new Map<Kind, number>();
  const titles = new Set<string>();
  const said = new Set<unknown>();
  const out: Tale[] = [];
  for (const { s } of all) {
    const u = used.get(s.kind) ?? 0;
    if (u >= 2 || out.length >= n) continue;
    // Try a few tellings, so that two sacks do not leave the same ghost.
    for (let k = 0; k < 6; k++) {
      const t = tell(w, c, s, k, said);
      if (titles.has(t.title)) continue;
      titles.add(t.title);
      out.push(t);
      used.set(s.kind, u + 1);
      break;
    }
  }
  return out;
}
