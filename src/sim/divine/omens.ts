// Prophecy, as it reaches a ruler: in words that are always true, and nearly always misunderstood. A pious ruler asks
// before a war, hears what it hopes to hear, and marches a little surer. When the war is over everyone sees what was
// really said. Every line here is true whichever side wins, and that is the whole trick.
import { F, P, ev } from '../core';
import { clamp } from '../dmath';
import { chance, pick } from '../rng';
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
];
/** Before the march. What was said is kept with the war until it is over. */
export function ask(w: World, W: War, a: Polity, d: Polity) {
  const r = a.ruler;
  const f = w.religions[a.rel];
  if (!f || r.beast !== undefined || r.piety < 0.45 || f.zeal < 0.25) return;
  if (!chance(w, r.piety * (0.25 + 0.5 * f.zeal))) return;
  const k = Math.min(
    LINES.length - 1,
    Math.floor(
      pick(
        w,
        LINES.map((_, i) => i),
      ),
    ),
  );
  W.omen = { k, by: r.name, rel: f.id };
  // Whoever believes that heaven is on their side marches with a steadier step.
  a.legit = clamp(a.legit + 0.04);
  const x = LINES[k];
  ev(
    w,
    'faith',
    a.cells + d.cells > 200 ? 2 : 1,
    `Before marching on ${P(d)}, ${r.name} of ${P(a)} asks the priests of ${F(f)} how it will go. "${x.say}," they say. "${x.read}," says ${r.name}`,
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
      ? `The ${W.name} is won, as the priests had said. "${x.say}." ${end}. ${f ? `The temples of ${F(f)} fill up` : ''}`.trim()
      : `People go back to what ${m.by} was told before the ${W.name}: "${x.say}." ${end}`,
    A.cap,
  );
}
export const wordsOf = (W: War) => (W.omen ? { ...LINES[W.omen.k], by: W.omen.by } : null);
