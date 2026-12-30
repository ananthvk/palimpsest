// Gods and engines. Where people know how a thing is done they need nobody to do it for them, and where a god does it they
// need not know how. So the two take the ground from under each other. Neither can win for good, because each is at its
// weakest when it has had its own way: engines foul the air and burn down, gods that are feared are prayed to with a plan.
// A realm that has lived long with both sometimes finds that one can run on the other.
import { P, V, ev, fresh, upper } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import type { God, Pan } from '../pantheon';
import { chance, pick } from '../rng';
import { isOn, num } from '../rules';
import { TK, has } from '../tech';
import type { Polity, World } from '../types';
import { killGod } from './mortality';

export type Stance = 'altars' | 'engines' | 'both';
/** Where a realm stands between the two. */
export interface Footing {
  /** 0 is all gods, 1 is all engines. */ at: number;
  /** Fresh memory of what gods have done here, and of what engines have done. Both fade in a lifetime. */
  awe: number;
  soot: number;
  /** How much a god that hurts its own has cost the gods here. */ hurt: number;
  stance?: Stance;
  since: number;
  /** Years in a row that it has had much of both. */ peace: number;
  /** The last year it did something to the other side. */ struck?: number;
}
export interface Told {
  y: number;
  s: string;
}
const EVERY = 5;
/** What makes people trust engines, and how much. */
const TRUST: [number, number][] = [
  [TK.wheel, 0.03],
  [TK.printing, 0.08],
  [TK.science, 0.16],
  [TK.steam, 0.14],
  [TK.enlighten, 0.1],
  [TK.electric, 0.16],
  [TK.medicine, 0.1],
  [TK.radio, 0.08],
  [TK.atom, 0.07],
  [TK.computers, 0.1],
];
export const engineOf = (p: Polity) => TRUST.reduce((s, [t, v]) => s + (has(p.k0, p.k1, t) ? v : 0), 0);

const godOf = (w: World, pan: Pan, p: Polity): God | null => {
  const g = pan.gods[(pan.of[p.rel] ?? 0) - 1];
  return g && !g.fell ? g : null;
};
/** Gods of making and thinking like engines, and engines like them. */
const handy = (g: God) => (g.auth ?? []).some(h => h.k === 'craft' || h.k === 'thought' || h.k === 'lore');
const blank = (p: Polity, y: number): Footing => ({
  at: clamp(0.15 + 0.5 * engineOf(p)),
  awe: 0,
  soot: 0,
  hurt: 0,
  since: y,
  peace: 0,
});
/** How much a god weighs in a realm, 0 to 1. */
function altarOf(w: World, p: Polity, g: God | null, f: Footing): number {
  const r = w.religions[p.rel];
  if (!g || !r) return 0.1;
  const near = 0.22 + 0.1 * (g.rank ?? 0) + 0.3 * Math.min(1, g.share / 0.3) + 0.3 * r.zeal;
  return clamp(near + 0.5 * f.awe - 0.5 * f.hurt - 0.25 * (g.strain ?? 0));
}
/** Moves one realm a little towards whichever has done more for it lately. */
function lean(w: World, p: Polity, f: Footing, g: God | null) {
  const c = w.cities[w.city[p.cap]];
  const burned = w.energy?.burned;
  const mine = burned && w.year - burned.y < EVERY && w.own[burned.cell] === p.id ? 0.7 : 0;
  // Smoke in the capital, poisoned ground, and a power station that is not there any more.
  const lie = c?.waste?.lie;
  f.soot = clamp(
    f.soot * 0.9 + mine + 0.09 * (lie?.smoke ?? 0) + 0.12 * (lie?.hot ?? 0) + 0.12 * (w.taint?.[p.cap] ?? 0),
  );
  const done = g && w.year - g.lastY < EVERY ? 0.05 : 0;
  f.awe = clamp(f.awe * 0.9 + done);
  f.hurt = clamp(f.hurt * 0.9 + 0.06 * (g?.dread ?? 0));
  // The devout and the curious see the same steam and draw different conclusions. So do those who have taken a side.
  const [, devout, , , curious_] = w.cultures[p.cul].tr;
  const side = (x: Stance) => (f.stance === x ? 1.3 : 1);
  const e = engineOf(p) * (1 - 0.6 * f.soot) * (0.6 + curious_) * side('engines') * num(w, 'engines.engines');
  const d = altarOf(w, p, g, f) * (0.5 + devout) * side('altars') * num(w, 'engines.gods');
  const to = e / (e + d + 0.05);
  f.at = clamp(f.at + (to - f.at) * 0.07);
  const calm = !p.wars && w.unrest[p.cap] < 0.45;
  f.peace = e > 0.45 && d > 0.4 && f.at > 0.4 && f.at < 0.64 && calm ? f.peace + EVERY : 0;
}
const say = (w: World, s: string, lv: 0 | 1 | 2 | 3, at: number) => {
  const told = (w.divine!.told ??= []);
  told.push({ y: w.year, s: upper(s) });
  if (told.length > 40) told.shift();
  ev(w, 'god', lv, s, at);
};
const TAKES: Record<Stance, (p: string, g: string, at: string) => string[]> = {
  engines: (p, g, at) => [
    `${p} takes ${g} off its coins and puts a wheel there. The priests are offered work, with hours`,
    `A prayer for rain is to be said in ${at}, and somebody asks why the pumps are not simply switched on. ${p} has no answer, and then no state priests`,
    `${p} begins to measure miracles. ${g} is given a form to fill in`,
    `The school of ${at} teaches the weather before it teaches ${g}. Within one generation ${p} has emptier temples, and umbrellas`,
    `${p} taxes the temples of ${g} like any other business. It turns out that most of them run at a loss`,
    `A lamp is lit in ${at} that no priest has blessed, and it burns. People of ${p} stand round it all night, waiting for ${g} to say something`,
  ],
  altars: (p, g, at) => [
    `${p} lets the furnaces go out on every holy day of ${g}, and there are more holy days each year`,
    `Engines of ${p} may only run with a blessing now, renewed by the month. Those in ${at} are very well blessed and rather slow`,
    `The engineers of ${at} are asked by ${p} to explain themselves to ${g}, on their knees`,
    `${p} closes the lecture halls of ${at} for the winter, and then for good. ${g} is said to have found the questions tiring`,
    `Whoever builds an engine in ${p} now builds a shrine to ${g} beside it, of at least the same size`,
    `A bridge near ${at} falls down, and ${p} asks who prayed over it. Nobody had. From now on somebody does, for ${g}, and the sums are left out`,
  ],
  both: (p, g, at) => [
    `In ${at} the great turbine is started with a hymn to ${g}, and has not failed since. ${p} stops asking which of the two did it`,
    `${p} makes peace between its temples and its workshops. ${g} gets the first hour of the day, and the mains`,
    `Doctors and healers of ${g} share one house in ${at}, and one kitchen. ${p} pays for the soup, and nobody asks which of them cured whom`,
    `In ${at} they find that a wire laid round a shrine of ${g} carries more than it should. ${p} pays the shrine for it, by the month`,
    `${g} asks ${p} for a railway. It is built, and one carriage of every train stays empty, and is never late`,
    `The priests of ${g} learn to read gauges and the engineers of ${p} learn to be quiet for a minute. Both say it helps`,
  ],
};
/** A realm says aloud what it has been thinking for a while. */
function stand(w: World, p: Polity, f: Footing, g: God) {
  let now = f.stance;
  if (f.stance === 'both' ? f.peace : f.peace >= 60 && chance(w, 0.12)) now = 'both';
  else if (f.at > 0.62) now = 'engines';
  else if (f.at < 0.36 && engineOf(p) > 0.4) now = 'altars';
  else if (
    (now === 'engines' && f.at < 0.52) ||
    (now === 'altars' && f.at > 0.48) ||
    (now === 'both' && !f.peace)
  ) {
    now = undefined;
  }
  if (now === f.stance || w.year - f.since < 25) return;
  f.stance = now;
  f.since = w.year;
  if (now && p.cells > 12) {
    say(w, fresh(w, TAKES[now](P(p), g.name, nearCity(w, p.cap))), p.cells > 60 ? 2 : 1, p.cap);
  }
}
/** The god that a realm of engines has most to fear or to dislike. */
function enemy(w: World, pan: Pan, p: Polity, own: God | null): God | null {
  let best: God | null = null;
  let v = 0.25;
  for (const [q, r] of p.relto) {
    const o = w.pol[q];
    if (!o || o.died) continue;
    const g = godOf(w, pan, o);
    if (!g || g === own) continue;
    const x = -r.op + 0.5 * (g.dread ?? 0);
    if (x > v) {
      v = x;
      best = g;
    }
  }
  if (own && (own.dread ?? 0) > v) best = own;
  return best;
}
/** A god does something about engines that pray to nobody. */
function godStrikes(w: World, p: Polity, f: Footing, g: God) {
  g.power -= 7;
  g.deeds++;
  f.awe = clamp(f.awe + 0.35);
  // People who are hit do not all draw the conclusion that was meant.
  f.hurt = clamp(f.hurt + 0.2);
  p.dim = clamp((p.dim ?? 0) + 0.35);
  w.dev[p.cap] *= 0.93;
  const at = nearCity(w, p.cap);
  say(
    w,
    fresh(w, [
      `Every lamp of ${P(p)} goes out in the same second. In the dark, ${g.name} clears a throat the size of a valley`,
      `${g.name} sits down on the railway outside ${at} and does not get up for a year. ${P(p)} learns to walk again`,
      `The engines of ${at} begin to say the name of ${g.name} with every stroke. ${P(p)} has them stopped, and then has nothing`,
    ]),
    2,
    p.cap,
  );
}
/** People build something to be left alone with. */
function peopleStrike(w: World, pan: Pan, p: Polity, f: Footing, g: God, own: boolean) {
  const at = nearCity(w, p.cap);
  p.gold *= 0.7;
  if (!has(p.k0, p.k1, TK.atom) || own || g.id === pan.you || !chance(w, 0.4)) {
    const was = g.power;
    g.power *= 0.6;
    g.strain = clamp((g.strain ?? 0) + 0.04);
    say(
      w,
      fresh(w, [
        `${P(p)} strings wires round ${at} that hum on the note of prayer. ${own ? 'Its own god' : 'The god of its neighbours'}, ${g.name}, hears nothing from there but a kind of rain`,
        `Engineers in ${at} find out which way prayers go, and put a mirror there. ${g.name} gets very little that year${was > 20 ? ', and had been counting on it' : ''}`,
      ]),
      2,
      p.cap,
    );
    return;
  }
  // The other way is to go up there.
  const odds = clamp(
    0.1 + 0.35 * f.at + (has(p.k0, p.k1, TK.computers) ? 0.12 : 0) - 0.13 * (g.rank ?? 0) - g.power / 160,
    0.03,
    0.5,
  );
  if (chance(w, odds)) {
    const how = `shot down by ${p.name}`;
    const line = fresh(w, [
      `${P(p)} fires one rocket straight up from ${at}, at nothing anybody can see. It hits. ${g.name} comes down over three countries.`,
      `An expedition of ${P(p)} walks into the place where ${g.name} lives, with a machine on a cart, and walks out with the cart.`,
    ]);
    (w.divine!.told ??= []).push({ y: w.year, s: upper(line.replace(/\.$/, '')) });
    killGod(w, pan, g, how, line);
    for (const id of w.alive) {
      const o = w.pol[id];
      const r = o.relto.get(p.id);
      if (r && pan.of[o.rel] === g.id) r.op = clamp(r.op - 0.6, -1, 1);
    }
    return;
  }
  const c = w.cities[w.city[p.cap]];
  if (c) {
    const dead = c.pop * 0.12;
    c.pop -= dead;
    w.stats.dead += dead;
  }
  f.awe = clamp(f.awe + 0.6);
  g.power *= 0.8;
  say(
    w,
    fresh(w, [
      `${P(p)} fires one rocket straight up from ${at}, at ${g.name}. It comes back down, to the same place, very much faster`,
      `The expedition of ${P(p)} against ${g.name} returns to ${at} after nine days. All of them are polite now, and none of them blink`,
    ]),
    2,
    p.cap,
  );
}
/** A smaller quarrel, in one town, for one afternoon. */
function brawl(w: World, p: Polity, f: Footing, g: God) {
  const towns = w.cities.filter(c => c && !c.dead && c.pop > 6 && w.own[c.cell] === p.id);
  const c = pick(w, towns);
  if (!c) return;
  w.unrest[c.cell] = clamp(w.unrest[c.cell] + 0.15);
  if (f.at > 0.5) f.hurt = clamp(f.hurt + 0.04);
  else f.soot = clamp(f.soot + 0.04);
  say(
    w,
    fresh(w, [
      `The weavers of ${V(c)} carry a loom into the temple of ${g.name} and ask for it to be judged. It is found to be only a loom, and both sides are disappointed`,
      `A healer of ${g.name} and a doctor compete for one patient in ${V(c)}. The patient gets better during the argument, and leaves`,
      `Somebody puts an iron rod on the temple of ${g.name} in ${V(c)}, against lightning. The priests take it as a remark`,
      `In ${V(c)} a machine that sells blessings of ${g.name} for a coin is smashed twice in one week, once by priests and once by engineers`,
      `A clockmaker in ${V(c)} shows that the bells of ${g.name} have been four minutes wrong for a century. There is a fight, and nobody can agree when it began`,
    ]),
    0,
    c.cell,
  );
}
/** How well a god hears the people of a realm, around 1. */
const HEARD: Record<Stance, number> = { engines: 0.75, altars: 1.12, both: 1.12 };

export function engines(w: World, pan: Pan) {
  if (!isOn(w, 'engines') || w.year % EVERY !== 3) return;
  const d = w.divine!;
  const loud = (d.struck ?? 0) + 12 < w.year;
  const ear = pan.gods.map(() => 0);
  const all = pan.gods.map(() => 0);
  const stage: { p: Polity; f: Footing; g: God | null }[] = [];
  for (const id of w.alive) {
    const p = w.pol[id];
    const f = (p.footing ??= blank(p, w.year));
    const g = godOf(w, pan, p);
    lean(w, p, f, g);
    if (g) {
      stand(w, p, f, g);
      const k = g.id - 1;
      const hears = (1.2 - 0.75 * f.at + (handy(g) ? 0.45 * f.at : 0)) * (f.stance ? HEARD[f.stance] : 1);
      all[k] += p.pop;
      ear[k] += p.pop * hears;
    }
    if (f.stance === 'both')
      {for (const c of w.cities) if (c && !c.dead && w.own[c.cell] === id) w.unrest[c.cell] *= 0.97;}
    if (engineOf(p) > 0.35 && p.cells > 8) stage.push({ p, f, g });
  }
  for (const g of pan.gods) g.heard = all[g.id - 1] ? ear[g.id - 1] / all[g.id - 1] : 1;
  if (!stage.length || !loud || !chance(w, 0.35 * num(w, 'engines.clash'))) return;
  const { p, f, g } = pick(w, stage);
  if (w.year - (f.struck ?? -99) < 40) return;
  const foe = enemy(w, pan, p, g);
  if (f.stance === 'engines' && foe) {
    // Whichever moves first. A god with much to spend does not wait.
    if (foe.id !== pan.you && foe.power > 14 && chance(w, 0.5)) godStrikes(w, p, f, foe);
    else if (has(p.k0, p.k1, TK.electric)) peopleStrike(w, pan, p, f, foe, foe === g);
    else return;
  } else if (g && chance(w, 0.5)) {
    brawl(w, p, f, g);
    return;
  } else return;
  f.struck = d.struck = w.year;
}
/** How fast a realm learns, with its gods looking over its shoulder. */
export function curious(w: World, own: number): number {
  const f = own && w.pan?.free ? w.pol[own].footing : undefined;
  if (!f) return 1;
  return 0.92 + 0.22 * f.at + (f.stance === 'both' ? 0.08 : f.stance === 'altars' ? -0.1 : 0);
}
