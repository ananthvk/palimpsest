// What people say about those they once fought. Who says it depends on how long ago it was, and what is said depends on
// how that war went: who began, who lost land, who starved, how many never came home.
import type { War } from '../sim/types';

/** A war as one of its two sides remembers it. */
export interface Remembered {
  war: War;
  /** Whether it was the others who began. */ theyBegan: boolean;
  /** Years since the last of it. */ since: number;
  over: boolean;
}
/** Somebody who could still have seen it, or who has it from somebody. */
function tellers({ since, over }: Remembered): string[] {
  if (!over) return ['The one who carries the letters', 'My neighbour’s boy, who is there now,', 'Everybody at the well', 'The widow at the corner'];
  if (since < 25) return ['My brother', 'The man who sells us lamp oil', 'Our smith, who walks with a stick now,', 'Anybody here over thirty'];
  if (since < 65) return ['My uncle', 'My grandmother', 'The oldest man in the inn', 'The one who sleeps by the oven'];
  if (since < 200) return ['A song we have', 'My grandmother’s grandmother', 'The stone at the crossroads', 'A rhyme for skipping rope'];
  return ['An old book', 'A song nobody finishes', 'The name of a field near here', 'A saying older than the bridge'];
}
/** What there is to say, each only where it happened. */
function matters({ war, theyBegan, since, over }: Remembered): string[] {
  const [lost, won] = theyBegan ? [war.takenA, war.takenD] : [war.takenD, war.takenA];
  const out: string[] = [];
  if (lost > won) {
    out.push('can name every village they kept', 'still calls their side of the hill ours', 'knows whose apples those really are');
  } else if (won > lost) {
    out.push('says they have never forgiven us the land, and walk past it slowly', 'says they still draw their maps the old way', 'says they count our cows as theirs');
  } else if (over) {
    out.push('says that nobody won it, and that they tell it otherwise', 'says both sides went home to the same fields, fewer');
  } else out.push('says that it will be over by the harvest, as last year', 'has stopped asking what it is for');
  if (theyBegan) out.push('can show you where they came over the hill', 'says they knocked first, with a ram');
  else out.push('says they blame us for beginning it. They would', 'goes quiet when you ask who began it');
  if (war.good) out.push(`says it ${over ? 'was' : 'is'} all about ${war.good}, whatever they tell you`);
  if (war.hungry) out.push('says you could hear the stomachs before the drums', 'says they ate their horses, and then the harness');
  if (war.holy) out.push('says they brought more priests than ladders', 'says their god was on their side, and ours was on ours, and it rained');
  if (war.dead > 40) out.push('counts the empty chairs before saying their name', 'says the river was no good to drink for a year');
  if (war.to && war.to - war.from > 12) out.push('was born in it, and learned to walk in it, and calls that their fault');
  if (over && since > 65) out.push('says they lose it in our version and win it in theirs', 'has forgotten what it was about, but not who it was with');
  return out;
}
/** Everything that can be said of this war, each teller with each matter. */
export function warTalk(it: Remembered): string[] {
  const who = tellers(it);
  // After a lifetime only songs and stones are left to ask, and those do not point, fall quiet or learn to walk.
  const alive = it.since < 65;
  const what = matters(it).filter(s => (alive ? it.over || !s.startsWith('was born') : /^(says|can name|has)/.test(s)));
  return what.flatMap((s, k) => who.map((_, j) => `${who[(j + k) % who.length]} ${s}`));
}
