// More ways for a ruler's vice or virtue to show. {r} is the ruler, {p} the realm, {t} its seat, {o} the other realm in it.
// The larger effects are in vices.ts. A line here may add colour, but nothing that would have to change the world.
import type { Vice, Virtue } from './vices';

const MORE: Record<Vice | Virtue, string[]> = {
  pride: [
    '{r} of {p} corrects the map in front of the envoys of {o}, with a thumb',
    'A poem about {r} is read to the guests from {o}. It has forty verses, and the doors are shut',
    '{r} of {p} sends {o} a portrait as a gift. It does not fit through any door they have',
    'The envoys of {o} bow to {r} in {t}, and are asked to do it again, for the painters',
    '{r} of {p} has the birthday made a holiday, and asks {o} why it is not one there',
    'In {t} the throne of {r} is raised by one step. Guests from {o} are given a lower stool to match',
  ],
  greed: [
    '{r} of {p} finds that nobody has ever paid for the use of wells',
    'There is now a fee in {p} for complaining about fees. {r} reads the complaints with interest',
    '{r} of {p} inherits a stranger, as the law now allows',
    'The coins of {p} come back from the mint a little lighter. {r} calls them elegant',
    'A guest in {t} is shown the treasury by {r}, and asked on the way out to turn out his pockets',
    '{r} of {p} gives a feast. The bill arrives the next morning, at every house that came',
    'Salt in {p} may now be bought at one shop. {r} knows the owner very well',
  ],
  lust: [
    'The gardener of the palace in {t} is dismissed, and then the gardener’s sister is made a countess by {r}',
    '{r} of {p} learns to play the lute in a week. Everybody knows for whom, except the person',
    'A window of the palace in {t} is bricked up. {r} finds another',
    'Two friends of {r} of {p} fight at dawn, and compare letters afterwards, and find the same words',
    '{r} of {p} signs a law late, and in the wrong place, and with somebody else’s ribbon round it',
    'The musicians in {t} are told by {r} to play louder, and to face the wall',
  ],
  envy: [
    '{r} of {p} asks every traveller from {o} whether it is really as good as they say, and hopes',
    'A tower in {t} is made four steps higher, once {r} has heard about the one in {o}',
    '{r} of {p} laughs about {o} at dinner, twice, and a little too long',
    '{r} of {p} hires the cook, the tailor and the gardener away from {o}, and it is still not the same',
    'The spies of {p} in {o} are asked by {r} to report on the curtains',
    '{r} of {p} reads an account of {o} with a pen in hand, and presses so hard that the paper tears',
  ],
  gluttony: [
    '{r} of {p} judges a pie contest in {t}, and asks for it to be held again',
    'The council of {p} is moved to the kitchen, because that is where {r} is',
    '{r} of {p} is told by the doctor to choose. The doctor is replaced',
    'A swan, inside it a goose, inside it a duck: {r} of {p} asks what is in the duck',
    'The horse of {r} is given the rest of its life off, in thanks. {p} looks for a larger one',
  ],
  wrath: [
    '{r} of {p} has a chess piece thrown into the sea, by a boat sent out for it',
    'The painters in {t} are doing the wall of the council room again. {r} was asked a question',
    '{r} of {p} forgives a man in the morning, and remembers in the afternoon what it was about',
    'Servants in {t} have a bell for when {r} is coming down the stairs, and another for how',
    'A letter to {p} is answered by {r} so briefly that three clerks sit up all night to lengthen it',
  ],
  sloth: [
    '{r} of {p} has not been seen before noon this year. In {t} noon has been moved a little',
    'A petition is laid before {r} of {p} for the ninth time. It is by the son of the man who wrote it',
    '{r} of {p} rules that everything stay as it is, and has somebody else write that down',
    'The hunt of {p} now brings the deer to the window of {r}',
    'An envoy waits in {t} for so long that he learns the language, marries and forgets what it was about. {r} has not asked',
    '{r} of {p} begins a history of the realm, and gets as far as choosing the paper',
  ],
  humility: [
    '{r} of {p} waits in a queue in {t}, and is told off for letting others go first',
    'A mason in {t} gets help with a heavy stone from a stranger, and only later asks why everybody stared. It was {r}',
    '{r} of {p} has the long title left off the coins, to make room for the date',
    'The praise singers of {p} are thanked by {r} and found honest work',
  ],
  charity: [
    '{r} of {p} asks how much the palace silver would come to in blankets, and then finds out',
    'The kitchens of {t} feed whoever comes to the back door. {r} has had the door made wider',
    '{r} of {p} buys a harvest that nobody else would, and sends it where there was none',
    'The prison for debtors in {t} is empty, because {r} has paid. The keeper asks what he should do now, and is paid too',
  ],
  faithfulness: [
    '{r} of {p} is offered a great deal to forget what was agreed with {o}, and shows {o} the offer',
    'An old treaty with {o} is found to have a hole in it. {r} of {p} has the hole mended',
    '{o} asks {p} for the help that was promised by somebody long dead. {r} sends it',
    'A clerk explains to {r} of {p} what the words to {o} could also mean. {r} knows what they were meant to mean',
  ],
  gratitude: [
    '{r} of {p} sends {o} seeds of the best pear in the palace garden, with a drawing of how to prune it',
    'When the news from {o} is good, {r} of {p} has the bells rung in {t}. The ringers ask twice',
    '{r} of {p} tells the council how well {o} does it, and asks whether one might simply learn from them',
    'A builder from {o} is given a medal in {t} by {r}, for a bridge that is not in {p}',
  ],
  temperance: [
    '{r} of {p} waters the wine, and then the speeches',
    'The royal hunt of {p} is ended by {r}, who says that the deer never did anything',
    '{r} of {p} asks at a feast in {t} who is going to eat all this. It is quiet for a while',
    'The wardrobe of {r} is sold in {t}, and it is enough for a harbour wall',
    '{r} of {p} goes to bed at nine, and so the wars with the wine cellar are over',
  ],
  patience: [
    'A shepherd from {o} is found on the wrong side of the border with four hundred sheep. {r} of {p} has him given breakfast',
    'The generals of {p} explain what {o} deserves. {r} asks them to explain it again after the harvest',
    '{r} of {p} answers {o} with a question, and the answer to that takes a year, and by then nobody is shouting',
    'For the third time {o} moves a fence, and for the third time {r} of {p} sends two men and a cart to put it back',
  ],
  diligence: [
    '{r} of {p} knows the price of nails in {t}, and mentions it to the man who sells them to the palace',
    'The roads of {p} are inspected by {r}, on foot, in March',
    '{r} of {p} has the archive put in order, and three men who had been dead for years are taken off the payroll',
    'Bridges in {p} get a number, a book and a day in the year. {r} thought of it, and checks',
    'A judge in {t} finds {r} in the back row, with a notebook',
  ],
};
/** The lines for one habit, filled in. Those that need another realm are left out when there is none. */
export const alsoShown = (habit: Vice | Virtue, by: { r: string; p: string; t: string; o?: string }) =>
  MORE[habit]
    .filter(s => by.o || !s.includes('{o}'))
    .map(s => s.replace(/\{([rpto])\}/g, (_, k: 'r' | 'p' | 't' | 'o') => by[k] ?? ''));
