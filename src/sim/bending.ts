// How one realm bends to another, and how it is later swallowed without a battle. Each is told in two halves: what happens, and
// what lies between the two, such as an old faith, an old debt or a time when it was the other way round.
import { C, F, P, V } from './core';
import type { Polity, World } from './types';

/** What is so between two realms, as sentences that begin with a full stop. */
function between(w: World, small: Polity, large: Polity): string[] {
  const lines: string[] = [];
  if (small.parent === large.id) lines.push(`. In ${small.born} it had left ${P(large)}, and now it is back`);
  if (large.parent === small.id) lines.push(`. ${P(large)} began as a part of it, in ${large.born}`);
  if (small.peak > large.cells) lines.push('. Once it was the larger of the two');
  if (small.rel !== large.rel) {
    lines.push(`. It may keep ${F(w.religions[small.rel])}, and ${F(w.religions[large.rel])} may send visitors`);
  }
  if (small.cul === large.cul) lines.push('. Nobody needs an interpreter for it', `. Both are ${C(w.cultures[small.cul])}, which makes it better or worse`);
  else lines.push(`. The papers are in the language of the ${C(w.cultures[large.cul])}`);
  if (w.year - small.born > 300) lines.push(`. It has stood for ${w.year - small.born} years`);
  if (small.exhaust > 0.5) lines.push('. There was nobody left to send to the front');
  return lines;
}
/** After a lost war: it keeps its name, and answers to another. */
export function kneels(w: World, small: Polity, large: Polity): string[][] {
  const [lord, vassal, who] = [P(large), P(small), small.ruler.name];
  const seat = w.cities[w.city[large.cap]];
  const lines = between(w, small, large);
  if (small.mil * 4 < large.mil) lines.push('. Both sides had counted the soldiers, and it had not taken long');
  if (small.ruler.amb > 0.7) lines.push(`. ${who} signs, and is already thinking of the day after`);
  if (small.ruler.dipl > 0.7) lines.push(`. ${who} talks the tribute down before signing`);
  if (w.year - small.ruler.from < 4) lines.push(`. ${who} had hardly begun to rule`);
  if (seat) lines.push(`. The tribute goes to ${V(seat)} every autumn, and will be called a gift`);
  return [
    [
      `${who} kneels: ${vassal} becomes a vassal of ${lord}`,
      `${vassal} may keep its flag, one step lower than that of ${lord}`,
      `${who} swears an oath to ${lord}. ${vassal} is a vassal now`,
      `${who} keeps the crown of ${vassal} and loses the last word to ${lord}`,
      `${vassal} may have no wars of its own any more. ${lord} will say which ones to join`,
      `An envoy of ${lord} moves into the palace of ${vassal}, and into the better rooms`,
      `${who} is received by ${lord} on a lower chair. ${vassal} is a vassal from today`,
    ],
    lines,
  ];
}
/** After many years beside each other, one of them ends on paper. */
export function absorbs(w: World, small: Polity, large: Polity, years: number): string[][] {
  const [lord, gone] = [P(large), P(small)];
  const rule = small.bond === 'union' ? 'shared rule' : 'overlordship';
  const lines = between(w, small, large).filter(line => !line.includes('visitors'));
  lines.push(`. ${small.ruler.name} is the last name on its list of rulers`, '. The clerks are taken over, with their chairs');
  if (small.reigns.length > 12) lines.push(`. ${small.reigns.length + 1} rulers had sat on its throne`);
  if (small.legit < 0.4) lines.push('. Hardly anybody there says a word against it');
  return [
    [
      `${lord} absorbs ${gone} after ${years} years of ${rule}`,
      `The last office of ${gone} is closed, after ${years} years beside ${lord}`,
      `${gone} becomes a province of ${lord}. It had felt like one for ${years} years`,
      `The seal of ${gone} is sent to ${lord} in a box, ${years} years after the oath`,
      `The border posts between ${gone} and ${lord} come down after ${years} years of ${rule}`,
      `A clerk crosses out ${gone} and writes ${lord}. It took ${years} years and no battle at all`,
    ],
    lines,
  ];
}
