// Every few generations one rival works on something large against the player, each in its own way. The player's
// priests see it coming, so there is time to spoil it. A spoiled plot costs the rival half of its power.
import { clamp } from './dmath';
import { rint, wpick } from './rng';
import { F, P, V, addRel, ev, fresh } from './core';
import { disk, nearCity } from './land';
import { act } from './powers';
import { angry, friends, mine, self } from './pacts';
import { forbidden, spared } from './heaven';
import type { Prayer } from './prayers';
import type { God, Pan } from './pantheon';
import type { Polity, World } from './types';

export const PLOT_YEARS = 24;
const flock = (w: World, pan: Pan) =>
  w.alive
    .map(i => w.pol[i])
    .filter(p => pan.of[p.rel] === self(pan) && p.cells > 14)
    .sort((a, b) => b.pop - a.pop);
/** The strongest neighbour that does not pray to the player. */
function foe(w: World, pan: Pan, p: Polity): Polity | null {
  let b: Polity | null = null;
  for (const [q, r] of p.relto) {
    const x = w.pol[q];
    if (r.border > 1 && !x.died && pan.of[x.rel] !== self(pan) && (!b || x.mil > b.mil)) b = x;
  }
  return b;
}
type Draft = Pick<Prayer, 'c' | 'pol' | 'want' | 's'>;
function draft(w: World, pan: Pan, g: God): Draft | null {
  const ours = flock(w, pan);
  const town = w.cities
    .filter(t => t && !t.dead && pan.of[w.rel[t.cell]] === self(pan))
    .sort((a, b) => b.pop - a.pop)[0];
  if (g.temper === 'war') {
    for (const p of ours.slice(0, 4)) {
      const q = foe(w, pan, p);
      if (q) {
        return {
          c: p.cap,
          pol: p.id,
          want: ['anoint', 'gold'],
          s: fresh(w, [
            `${g.name} is teaching the soldiers of ${P(q)} to sing. Their songs are about ${P(p)}. Give us a hero, or an army that gets paid`,
            `In ${P(q)} every smith works through the night, and ${g.name} pays for the coal. They are coming for ${P(p)}`,
          ]),
        };
      }
    }
    return null;
  }
  if (g.temper === 'craft') {
    const p = ours[0];
    if (!p) return null;
    return {
      c: p.cap,
      pol: p.id,
      want: ['gold', 'smite'],
      s: fresh(w, [
        `${g.name} sends ${p.ruler.name} of ${P(p)} a silver mirror, a tame bear and a very polite letter. A richer treasury would not need such friends. Neither would a new ruler`,
        `Strangers with full purses dine every night with ${p.ruler.name} of ${P(p)}. They all pray to ${g.name}. Fill the treasury before they do, or empty the throne`,
      ]),
    };
  }
  if (!town) return null;
  const c = town.cell;
  if (g.temper === 'harvest') {
    return {
      c,
      pol: 0,
      want: ['bless', 'shrine'],
      s: fresh(w, [
        `${g.name} is giving away bread in ${V(town)}, with a sermon baked into each loaf. Feed our people yourself, or give them a temple worth staying for`,
        `Kind strangers with seed corn have settled around ${V(town)}. They never mention ${g.name} until the second harvest`,
      ]),
    };
  }
  return {
    c,
    pol: 0,
    want: ['heal', 'calm'],
    s: fresh(w, [
      `Something of ${g.name}'s is asleep in the wells of ${V(town)}. Clean the water, or steady the people for what comes`,
      `The rats of ${V(town)} have started walking in lines. Only ${g.name} would find that funny. Protect us`,
    ]),
  };
}
export function plot(w: World, pan: Pan) {
  pan.nextPlot ??= w.year + 65 + rint(w, 30);
  if (w.year < pan.nextPlot) return;
  if (pan.league?.g === self(pan) || pan.prayers!.some(q => q.kind === 'plot')) {
    pan.nextPlot = w.year + 20;
    return;
  }
  pan.nextPlot = w.year + Math.round((75 + rint(w, 45)) / pan.hard);
  const free = pan.gods.filter(g => g.id !== self(pan) && !g.fell && !friends(w, pan, g.id));
  const g = wpick(
    w,
    free,
    x => (0.1 + x.share) * (angry(w, pan, x.id) ? 3 : 1) * (x.id === pan.lastPlot ? 0.3 : 1),
  );
  if (!g) return;
  const d = draft(w, pan, g);
  if (!d) return;
  pan.lastPlot = g.id;
  pan.prayers!.push({
    ...d,
    kind: 'plot',
    by: g.id,
    gift: 4,
    id: ++pan.prayerId!,
    y: w.year,
    until: w.year + PLOT_YEARS,
  });
  ev(w, 'god', 2, d.s, d.c);
}
/** The warning went unanswered. */
export function spring(w: World, pan: Pan, q: Prayer) {
  const g = pan.gods[q.by! - 1];
  const p = q.pol ? w.pol[q.pol] : null;
  if (g.fell || friends(w, pan, g.id) || spared(w, pan, q.pol || w.own[q.c])) return;
  const way = { war: 'hatred', craft: 'gold', harvest: 'bless', shadow: 'plague' } as const;
  if (forbidden(pan, way[g.temper])) return;
  const f = g.rel;
  const c = q.c;
  if (g.temper === 'war' && p) {
    const x = foe(w, pan, p);
    if (!x) return;
    act(w, { y: w.year, k: 'anoint', c: x.cap, a: x.id });
    act(w, { y: w.year, k: 'hatred', c: x.cap, a: x.id, b: p.id });
    ev(
      w,
      'god',
      3,
      fresh(w, [
        `The songs were true. ${x.ruler.name} leads ${P(x)} against ${P(p)}, and ${g.name} rides in front`,
        `${x.ruler.name} of ${P(x)} dreamed of ${g.name}, woke up certain and marched on ${P(p)}`,
        `${P(x)} comes for ${P(p)} with ${x.ruler.name} at its head. The banners carry the sign of ${g.name}`,
      ]),
      p.cap,
    );
  } else if (g.temper === 'craft' && p) {
    p.rel = f;
    p.legit = clamp(p.legit - 0.15, 0.02, 1);
    disk(w, p.cap, 7, (j, k) => addRel(w, j, f, 0.2 + 0.35 * k));
    ev(
      w,
      'god',
      3,
      fresh(w, [
        `${p.ruler.name} of ${P(p)} has been bought. The court kneels to ${F(w.religions[f])}, and the people are told to do the same`,
        `In ${P(p)}, ${p.ruler.name} takes the gift and the god that came with it. The new faith of the court is ${F(w.religions[f])}`,
        `${g.name} named a price and ${p.ruler.name} of ${P(p)} took it. The court now follows ${F(w.religions[f])}`,
      ]),
      p.cap,
    );
  } else if (g.temper === 'harvest') {
    disk(w, c, 9, (j, k) => {
      addRel(w, j, f, 0.2 + 0.35 * k);
      w.boon[j] = Math.max(w.boon[j], 1 + 0.8 * k);
    });
    ev(
      w,
      'god',
      3,
      fresh(w, [
        `Nobody in ${nearCity(w, c)} is hungry, and fewer each year remember ${mine(pan).name}. The bread of ${g.name} was very good`,
        `The fields around ${nearCity(w, c)} are heavy with the gifts of ${g.name}. It would be rude not to say thank you, and many do`,
        `${g.name} fed ${nearCity(w, c)} when ${mine(pan).name} was not looking. Full people change their minds easily`,
      ]),
      c,
    );
  } else if (g.temper === 'shadow') {
    act(w, { y: w.year, k: 'plague', c });
    act(w, { y: w.year, k: 'discord', c });
    disk(w, c, 5, (j, k) => addRel(w, j, f, 0.1 + 0.2 * k));
    ev(
      w,
      'god',
      3,
      fresh(w, [
        `What slept in the wells of ${nearCity(w, c)} wakes up. The dying ask ${mine(pan).name} why, and ${g.name} answers`,
        `Sickness walks into ${nearCity(w, c)}, and a kind stranger comes a day behind it, speaking of ${g.name}`,
        `${nearCity(w, c)} buries its dead and quarrels over whose fault it was. ${g.name} agrees with everyone`,
      ]),
      c,
    );
  }
}
export function foiled(w: World, pan: Pan, q: Prayer) {
  const g = pan.gods[q.by! - 1];
  const me = mine(pan);
  g.power *= 0.45;
  g.next = w.year + 8;
  pan.foiled = (pan.foiled ?? 0) + 1;
  disk(w, w.cultures[g.cul] && !w.cultures[g.cul].died ? w.cultures[g.cul].home : q.c, 8, (j, k) => {
    if (pan.of[w.rel[j]] === g.id) addRel(w, j, me.rel, 0.05 + 0.13 * k);
  });
  ev(
    w,
    'god',
    3,
    fresh(w, [
      `${me.name} spoils the plot of ${g.name}. Years of careful work, and half of ${g.name}'s power, come to nothing`,
      `The plot of ${g.name} fails in ${nearCity(w, q.c)}, in public. Even its own faithful have questions, and some take them to ${me.name}`,
      `${g.name} reaches for ${nearCity(w, q.c)} and finds ${me.name} already there. The retreat is expensive`,
    ]),
    q.c,
  );
}
