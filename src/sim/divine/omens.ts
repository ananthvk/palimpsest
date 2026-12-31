// Prophecy, as it reaches a ruler: in words that are always true, and nearly always misunderstood. A pious ruler asks
// before a war, hears what it hopes to hear, and marches a little surer. When the war is over everyone sees what was
// really said. Every line here is true whichever side wins, and that is the whole trick.
import { F, P, ev, fresh, nameOf, woven } from '../core';
import { clamp } from '../dmath';
import { chance, rint } from '../rng';
import type { Polity, War, World } from '../types';

export interface Omen {
  say: string;
  /** How the ruler took it. */ read: string;
  /** What it turned out to mean, after a victory, a defeat and neither. */ won: string;
  lost: string;
  drawn: string;
}
const o = (say: string, read: string, won: string, lost: string, drawn: string): Omen => ({
  say,
  read,
  won,
  lost,
  drawn,
});
const LINES: Omen[] = [
  o(
    'A great crown will be bowed before this ends',
    'It means theirs',
    'It did',
    'It was the crown of the one who asked',
    'Both crowns bowed, to the same treaty',
  ),
  o(
    'Whoever crosses the border will go down in the songs',
    'They will sing of me',
    'They sing of it still',
    'Nobody had asked which songs, and they are sad ones',
    'The song exists. It is short',
  ),
  o(
    'The soldiers will not be home for the harvest',
    'So they will be busy with the spoils',
    'They were',
    'They were not home for any harvest',
    'The harvest rotted, and that was all anyone got',
  ),
  o(
    'You will sleep in a palace that is not yours',
    'I will sleep in theirs',
    'The bed was too short',
    'It had a lock on the outside',
    'It was a tent by then, and it belonged to the quartermaster',
  ),
  o(
    'The gate will open by itself',
    'Their gate',
    'Somebody had been paid',
    'It was the gate at home',
    'It was the wind',
  ),
  o(
    'Your enemy will weep',
    'Then I will win',
    'The enemy did',
    'With joy, it was explained later',
    'Everyone did',
  ),
  o(
    'No arrow will find you',
    'I cannot die',
    'None did',
    'It was a horse, a debt and a winter. No arrow came into it',
    'None was fired that year in any case',
  ),
  o(
    'What you take you will keep',
    'I will take a great deal',
    'And so it was',
    'What was taken was a beating',
    'Nothing was taken, and it was kept',
  ),
  o(
    'The river will run the colour of your banner',
    'A sign of favour',
    'The dyers were delighted',
    'The banners were in it',
    'It ran the colour of mud, which was by then the colour of the banner',
  ),
  o(
    'This war will be your last',
    'There will be peace after it',
    'There was',
    'It was right about that',
    'So far',
  ),
  o(
    'Your name will be cut in stone',
    'Over the gate, I hope',
    'It was a large stone',
    'It was a gravestone, and well made',
    'The mason ran out of money after the first half',
  ),
  o(
    'Mothers will name their sons after you',
    'Naturally',
    'There were four of them in one class',
    'So that somebody would live up to it this time',
    'A few did, and shortened it',
  ),
  o(
    'The enemy will come to your table',
    'To beg',
    'They did, and the soup was cold on purpose',
    'They ate well, and stayed',
    'Both sides ate. Nobody spoke',
  ),
  o(
    'You will not need to walk back',
    'I will ride',
    'On a white horse',
    'On a cart, under a cloth',
    'There was a boat',
  ),
  o(
    'Count the birds over the field and you will know',
    'There will be many',
    'There were many. They follow the winner too',
    'There were many. That is what they come for',
    'Nobody remembered to count',
  ),
  o(
    'One of the two will be forgotten',
    'The other one',
    'People already ask what the other one was called',
    'It was a short list',
    'Both, within a generation',
  ),
  o(
    'Your spears will come back lighter',
    'From use',
    'They had been used',
    'They had been dropped',
    'Rust, mostly',
  ),
  o(
    'It will be decided by a door',
    'I will bring a ram',
    'It was left open, and somebody had paid for that',
    'It was the one behind the army',
    'It was the door of the treasury, and it was shut',
  ),
  o(
    'Heaven has already chosen',
    'I thought so',
    'It had',
    'It had not said whom, and nobody had asked',
    'It seems to have changed its mind twice',
  ),
  o(
    'You will see the sea',
    'Theirs, then',
    'It was very blue',
    'From a ship, leaving',
    'On a map, at the talks',
  ),
  o(
    'The old will bury the young',
    'That is war',
    'It was, and they did, and there was a parade afterwards',
    'It was, and they did',
    'It was, and they did, and nothing had changed',
  ),
  o(
    'Ask again when the snow comes',
    'By then it will be over',
    'It was over by then, and nobody asked',
    'By then there was nobody to ask on behalf of',
    'They did, and got the same answer',
  ),
  o(
    'The first to laugh will not be the last',
    'Then I will laugh later',
    'It was a long, loud laugh',
    'It was somebody else’s',
    'Nobody found it funny by the end',
  ),
  o(
    'Your enemy fears what you have forgotten',
    'They fear me',
    'They did, and it was enough',
    'It was the bridge',
    'It was the bill',
  ),
];
/** How the question is put. Every answer follows in the same breath. */
const asking = (r: string, p: string, d: string, f: string): string[] => [
  `Before marching on ${d}, ${r} of ${p} asks the priests of ${f} how it will go`,
  `${r} of ${p} cannot sleep, and has the priests of ${f} woken too. It is about ${d}`,
  `The army of ${p} is ready for ${d}. ${r} makes it wait a day, because the priests of ${f} have not spoken yet`,
  `${r} of ${p} sends a gift to the priests of ${f}, and then a question about ${d}, in that order`,
  `In front of everybody ${r} of ${p} kneels and asks ${f} for a word about ${d}. There is a pause`,
  `The priests of ${f} have sent ${r} of ${p} no message about ${d}, so ${r} goes to fetch one`,
  `${r} of ${p} has decided to march on ${d}, and asks the priests of ${f} whether to`,
];
const ANSWERS = (say: string, read: string, r: string): string[] => [
  `. "${say}," they say. "${read}," says ${r}`,
  `. The answer takes until evening: "${say}." "${read}," says ${r}, and sleeps well`,
  `. "${say}." ${r} nods. "${read}"`,
  `. They look at each other for a while. "${say}," says the oldest. "${read}," says ${r}, already in the saddle`,
];
/** Before the march. What was said is kept with the war until it is over. */
export function ask(w: World, W: War, a: Polity, d: Polity) {
  const r = a.ruler;
  const f = w.religions[a.rel];
  if (!f || r.beast !== undefined || r.piety < 0.45 || f.zeal < 0.25) return;
  if (!chance(w, r.piety * (0.25 + 0.5 * f.zeal))) return;
  const k = rint(w, LINES.length);
  W.omen = { k, by: r.name, rel: f.id };
  // Whoever believes that heaven is on their side marches with a steadier step.
  a.legit = clamp(a.legit + 0.04);
  const x = LINES[k];
  ev(
    w,
    'faith',
    a.cells + d.cells > 200 ? 2 : 1,
    woven(w, asking(r.name, P(a), P(d), F(f)), ANSWERS(x.say, x.read, r.name)),
    a.cap,
  );
}
/** After it. The faith is only as good as its last answer. */
export function reckon(w: World, W: War, win: 'a' | 'd' | '') {
  const m = W.omen;
  if (!m) return;
  const x = LINES[m.k];
  const f = w.religions[m.rel];
  const A = w.pol[W.a[0]];
  const end = win === 'a' ? x.won : win === 'd' ? x.lost : x.drawn;
  if (f && !f.died) f.zeal = clamp(f.zeal + (win === 'a' ? 0.04 : win === 'd' ? -0.03 : 0));
  if (win === 'd' && !A.died) A.legit = clamp(A.legit - 0.05);
  if (win === '' && !chance(w, 0.3)) return;
  ev(
    w,
    'faith',
    A.peak > 90 ? 2 : 1,
    win === 'a'
      ? fresh(w, [
          `The ${nameOf(W)} is won, as the priests had said. "${x.say}." ${end}${f ? `. The temples of ${F(f)} fill up` : ''}`,
          `"${x.say}," the priests had told ${m.by} before the ${nameOf(W)}. ${end}${f ? `. ${F(f)} asks for a new roof, and gets one` : ''}`,
          `After the ${nameOf(W)} everybody claims to have understood it at once: "${x.say}." ${end}`,
        ])
      : fresh(w, [
          `People go back to what ${m.by} was told before the ${nameOf(W)}: "${x.say}." ${end}`,
          `"${x.say}," the priests had said before the ${nameOf(W)}. ${end}. They had not lied, and they mention it`,
          `When the ${nameOf(W)} is over, somebody reads the old answer aloud again: "${x.say}." ${end}`,
        ]),
    A.cap,
  );
}
export const wordsOf = (W: War) => (W.omen ? { ...LINES[W.omen.k], by: W.omen.by } : null);
