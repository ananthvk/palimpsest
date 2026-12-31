// What a god says when it wants something from another. First why it comes, read off its own affairs: its temples, the war its
// people are in, what the other did last. Then the terms. Then how it leaves, in its own temper.
import { P, know, woven } from './core';
import { TK } from './tech';
import type { God, Pan } from './pantheon';
import type { Offer } from './pacts';
import type { City, World } from './types';

type Kind = Offer['kind'];
/** The largest town that prays to a god. */
function seatOf(w: World, pan: Pan, g: God): City | null {
  let best: City | null = null;
  for (const c of w.cities) {
    if (!c || c.dead || pan.of[w.rel[c.cell]] !== g.id) continue;
    if (!best || c.pop > best.pop) best = c;
  }
  return best;
}
/** Two realms at war, one of each god. */
function quarrel(w: World, pan: Pan, g: God, me: God): [string, string] | null {
  const of = (q: number) => pan.of[w.pol[q].rel];
  for (const id of w.active) {
    const { a, d } = w.wars[id];
    for (const [x, y] of [
      [a, d],
      [d, a],
    ]) {
      const theirs = x.find(q => of(q) === g.id);
      const ours = y.find(q => of(q) === me.id);
      if (theirs && ours) return [P(w.pol[theirs]), P(w.pol[ours])];
    }
  }
  return null;
}
/** Why it comes now. Everything here is so. */
function why(w: World, pan: Pan, g: God, me: God, kind: Kind, top?: God): string[] {
  const seat = seatOf(w, pan, g);
  const war = quarrel(w, pan, g, me);
  const past = pan.hist.length > 12 ? pan.hist[pan.hist.length - 12][g.id - 1] : undefined;
  const fades = past !== undefined && g.share < past * 0.85;
  const deed = me.last && w.year - me.lastY < 40 ? me.last : '';
  const o: string[] = [];
  if (seat) {
    o.push(
      kind === 'threat' ? `In ${seat.name} they ask me why I put up with you` : `They sing so loudly in ${seat.name} that I could hardly get away`,
    );
    if (w.plag[seat.cell] > 0) o.push(`${seat.name} is ill, and I would rather not ask who sent it`);
    if (know(w, seat.cell, TK.printing)) o.push(`They print my words in ${seat.name} now, with mistakes, and I have less time than I had`);
  }
  if (war) o.push(`${war[0]} and ${war[1]} are at it again, and both ask us to win`);
  if (deed && kind !== 'threat') o.push(`I saw what you did last. ${deed}, was it? It kept my priests awake`);
  if (deed && kind === 'threat') o.push(`${deed}, and you thought that nobody was looking`);
  if (fades) o.push('There are fewer candles for me than there were');
  if (g.dread && g.dread > 1) o.push('People still move their beds when my name is said');
  if (kind === 'pact' && top) o.push(`${top.name} is eating us both`, `Count the temples of ${top.name} some night, as I do`);
  if (kind === 'tribute') o.push('You are large and I am tired', 'My priests have had enough of your miracles');
  if (kind === 'bribe') o.push('I swore an oath against you with the others', 'The league bores me, and the others talk over me');
  if (kind === 'threat') o.push('Small gods should pay for the sky they use');
  if (kind === 'pact' && !top) o.push('We could waste a century on each other');
  return o;
}
const TERMS: Record<Kind, (pay: number, years: number) => string[]> = {
  bribe: (pay, years) => [
    `. For ${pay} power I could forget the oath, for ${years} years`,
    `. ${pay} power, and I go home for ${years} years`,
  ],
  tribute: (pay, years) => [
    `. Take ${pay} power, and look elsewhere for ${years} years`,
    `. ${pay} power for ${years} years of peace`,
    `. What do ${years} quiet years cost? I thought of ${pay} power`,
  ],
  threat: (pay, years) => [
    `. ${pay} power, or you will feel my full attention`,
    `. ${pay} power buys you ${years} years without me`,
    `. I would like ${pay} power. I would also like you to ask what happens otherwise`,
  ],
  pact: (_, years) => [
    `. Keep your miracles off my people for ${years} years, and I will keep mine off yours`,
    `. ${years} years, your people yours and mine mine`,
    `. Let us leave each other’s altars alone for ${years} years`,
  ],
};
/** How each kind of god takes its leave. */
const LEAVES: Record<God['temper'], Record<'kind' | 'cold', string[]>> = {
  war: { kind: ['. I do not ask twice', '. My people need the spears elsewhere'], cold: ['. I have not been in a good war for years', '. Choose your side of the field'] },
  harvest: { kind: ['. There is sowing to be done', '. Nobody ever ate a victory'], cold: ['. A field can also be salted', '. I know when your granaries are empty'] },
  craft: { kind: ['. I have had it written down already', '. It is cheaper, I did the sum'], cold: ['. I have read your priests’ letters', '. It would be a pity about the bridges'] },
  shadow: { kind: ['. You will not see me leave', '. Do not look so surprised'], cold: ['. Your king sleeps badly, does he not', '. I have plagues to spare'] },
};
/** The whole speech, as an offer carries it. */
export function overture(w: World, pan: Pan, g: God, me: God, offer: Pick<Offer, 'kind' | 'pay' | 'years'>, top?: God): string {
  const { kind, pay, years } = offer;
  return woven(w, why(w, pan, g, me, kind, top), TERMS[kind](pay, years), ['', ...LEAVES[g.temper][kind === 'threat' ? 'cold' : 'kind']]);
}
