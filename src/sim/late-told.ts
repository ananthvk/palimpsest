// What is said about the last age: how the great table empties, and how an ark leaves. Every reason is read off the world.
import { P, V } from './core';
import { thingsAt } from './placewords';
import type { City, Polity, World } from './types';

/** Why a council of realms comes to nothing. The seat, the strongest, the quarrels and the years are asked, in this order. */
export function tableEmpties(w: World, hub: City, strong: Polity | null, years: number): string[] {
  if (hub.dead) return [`${V(hub)} is gone, and no one agrees where to meet`];
  if (strong) {
    const part = Math.round((100 * strong.pop) / w.stats.pop);
    return [
      `${P(strong)} leaves the table, and no one can make it come back`,
      `${P(strong)} feeds ${part} in a hundred of all people alive, and sees no reason to ask the others`,
    ];
  }
  const said = [
    'No one votes to end it. They simply stop coming',
    'Its last resolution condemns everyone',
    ...(years > 90 ? [`After ${years} years there is nobody left who remembers why it was founded`] : []),
  ];
  for (const id of w.active.slice(0, 3)) {
    const [a, b] = [w.pol[w.wars[id].a[0]], w.pol[w.wars[id].d[0]]];
    if (!a || !b) continue;
    said.push(
      `${P(a)} and ${P(b)} are at war, and each will only come if the other does not`,
      `It has met ${years > 60 ? 'for two generations' : 'for years'} to prevent wars, and ${w.active.length === 1 ? 'one is' : `${w.active.length} are`} going on`,
    );
  }
  return said;
}
/** What an ark leaves behind and what it takes. `years` is how long it will be on its way. */
export function arkLeaves(w: World, from: City, years: number): string[] {
  const near = thingsAt(w, from.cell)[0];
  const left = Math.round(from.pop);
  return [
    years > 110 ? 'No one now living will see it arrive' : `Those who are children now may hear, in ${years} years, whether it arrived`,
    `It will be on its way for ${years} years${years > 60 ? ', so the captain has been told to have grandchildren' : ''}`,
    ...(left > 50 ? [`The rest of ${V(from)} stands on its roofs`] : []),
    ...(near ? [`Each of them was allowed one thing from home. Many took a picture of the ${near}`] : []),
    'They took seeds, songs and one very old tree',
  ];
}
/** How a council of realms begins. `ended` is how many wars it settled on its first day. */
export function tableSet(w: World, seat: City, ended: number): string[] {
  const host = w.pol[w.own[seat.cell]];
  const biggest = w.pol[w.stats.big];
  return [
    'The first session is spent on the shape of the table',
    ...(ended ? [ended === 1 ? 'One war ends the same week' : `${ended} wars end the same week`] : []),
    ...(w.active.length ? [`${w.active.length === 1 ? 'One war goes' : `${w.active.length} wars go`} on while they speak`] : []),
    ...(biggest && host && biggest !== host ? [`${P(biggest)} had wanted it at home, and says so in every speech`] : []),
    ...(biggest === host ? [`It meets where the strongest can hear it best`] : []),
  ];
}
