// What passes between kinds. Wars leave grudges, and the long lived keep them longer. Good neighbours wear them down.
// Kinds rise late: children of two peoples, a people that went away for too long, a beast that learned to keep a fire.
// Kinds fade, and when they do the record says what took them.
import { clamp } from './dmath';
import { C, P, V, addCul, cellsOf, ev, fresh, know, learn } from './core';
import { chance, pick, rint, wpick } from './rng';
import { addCulture, folkFaith, traitsFor } from './create';
import { creole, daughter, newLang } from './language';
import { disk, nearCity, region } from './land';
import { houseFalls, closeReign, crown, newDyn, newRuler } from './realm';
import { TK } from './tech';
import { RACES, kindOf, regard, tables, type Tables } from './race';
import type { World } from './types';

/** What has taken people from a kind, in thousands. */
export interface Losses {
  war: number;
  plague: number;
  hunger: number;
  /** Cells that went over to each other kind, net. */ to: number[];
}
export interface Wrong {
  y: number;
  s: string;
}
export interface Kinds {
  /** Who most people were in each cell at the last count. */ at: Uint8Array;
  pop: number[];
  peak: number[];
  peakY: number[];
  /** The year a kind appeared. 0 is before memory, -1 is not yet. */ rose: number[];
  gone: number[];
  how: string[];
  lost: Losses[];
  /** What kind a holds against kind b, at a * n + b. */ grudge: number[];
  /** The deed each grudge is told about. */ why: (Wrong | null)[];
  /** 1 once a kind has been called fading. */ low: number[];
  /** Realms whose mixture has been remarked on. */ mixed: number[];
}
function begin(w: World, t: Tables): Kinds {
  const there = new Set(w.cultures.filter(c => c).map(c => c.kind ?? 0));
  const zero = () => new Array(t.n).fill(0);
  const at = new Uint8Array(w.m.n);
  for (const i of w.m.landCells) at[i] = kindOf(w, w.cul[i]);
  return {
    at,
    pop: zero(),
    peak: zero(),
    peakY: zero(),
    rose: t.folk.map((_, k) => (there.has(k) ? 0 : -1)),
    gone: zero(),
    how: t.folk.map(() => ''),
    lost: t.folk.map(() => ({ war: 0, plague: 0, hunger: 0, to: zero() })),
    grudge: new Array(t.n * t.n).fill(0),
    why: new Array(t.n * t.n).fill(null),
    low: zero(),
    mixed: [],
  };
}
export function peoples(w: World) {
  const t = tables(w.m);
  if (!t) return;
  const K = (w.kinds ??= begin(w, t));
  battles(w, t, K);
  if (w.year % 10 === 0) {
    count(w, t, K);
    ownFields(w, t, K);
    halves(w, t, K);
    partings(w, t, K);
    firstFires(w, t, K);
  }
  throne(w);
}

// ---- grudges
function battles(w: World, t: Tables, K: Kinds) {
  for (let k = 0; k < w.clash.length; k += 3) {
    const a = w.pol[w.clash[k]];
    const d = w.pol[w.clash[k + 1]];
    const i = w.clash[k + 2];
    const ka = kindOf(w, a.cul);
    const kd = kindOf(w, d.cul);
    const here = kindOf(w, w.cul[i]);
    const dead = w.pop[i] * 0.05;
    K.lost[here].war += dead;
    // The risen lose nobody. They only change sides. The bitten do the same, though fewer of them get up.
    const [ra, rd] = [t.races[ka], t.races[kd]];
    if (ra.risen || rd.risen) raise(w, i, ra.risen ? a.cul : d.cul, dead * 0.7);
    else if (ra.drinks || rd.drinks) raise(w, i, ra.drinks ? a.cul : d.cul, dead * 0.25);
    if (here === ka) continue;
    const at = here * t.n + ka;
    if (w.occ[i] === a.id && regard(w, t, here, ka) < -0.15) {
      const ran = w.pop[i] * RACES.flight;
      w.pop[i] -= ran * 0.6;
      addCul(w, i, a.cul, RACES.flight);
      K.lost[here].war += ran * 0.6;
    }
    K.grudge[at] = Math.min(
      1,
      K.grudge[at] + RACES.hurt * Math.min(1, w.pop[i] * t.weight[here] * 0.08) * (1 - K.grudge[at]),
    );
    const town = w.city[i] ? w.cities[w.city[i]] : null;
    const old = K.why[at];
    if (town && town.pop > 5 && w.occ[i] === a.id && (!old || w.year - old.y > 90 * t.pace[here])) {
      K.why[at] = { y: w.year, s: `${P(a)} took ${V(town)}` };
      K.grudge[at] = Math.min(1, K.grudge[at] + 0.08);
      if (K.grudge[at] > 0.16 && town.pop > 14 && chance(w, 0.35)) {
        ev(
          w,
          'culture',
          1,
          fresh(w, [
            `The ${t.folk[here].many} write down what the ${t.folk[ka].many} did at ${V(town)}, in the book they do not close`,
            `Among the ${t.folk[here].many} the word for ${t.folk[ka].name} changes this year. ${V(town)} is why`,
            `${V(town)} falls to the ${t.folk[ka].many}. The ${t.folk[here].many} light a lamp there and swear not to let it go out`,
            `No ${t.folk[here].name} will sell to the ${t.folk[ka].many} after ${V(town)}. Most of them mean it`,
          ]),
          i,
        );
      }
    }
  }
}
/** Those who fall among the risen are up again by morning, on the other side. */
function raise(w: World, i: number, cul: number, back: number) {
  if (kindOf(w, w.cul[i]) === kindOf(w, cul)) w.pop[i] += back * 0.5;
  else if (w.pop[i] > 0.3) {
    w.pop[i] += back;
    addCul(w, i, cul, back / w.pop[i]);
  }
}

// ---- the count
const REASON: Record<'war' | 'plague' | 'hunger', string> = {
  war: 'War took more of them than anything else',
  plague: 'Sickness took more of them than anything else',
  hunger: 'Bad years took more of them than anything else',
};
/** What did most to bring a kind low, from the record. */
export function reason(t: Tables, K: Kinds, k: number): string {
  const L = K.lost[k];
  const most = (['war', 'plague', 'hunger'] as const).reduce((a, b) => (L[b] > L[a] ? b : a));
  const to = L.to.reduce((a, v, j) => (v > (L.to[a] ?? 0) ? j : a), 0);
  const ground = L.to[to] > 12 ? `Their valleys filled up with ${t.folk[to].many}` : '';
  const killed = L[most] > K.peak[k] * 0.12 ? REASON[most] : '';
  return ground && killed
    ? `${ground}. ${killed}`
    : ground || killed || 'There were never many of them, and few were born';
}
function count(w: World, t: Tables, K: Kinds) {
  const pop = new Array(t.n).fill(0);
  const cells = new Array(t.n).fill(0);
  for (const i of w.m.landCells) {
    const a = kindOf(w, w.cul[i]);
    pop[a] += w.pop[i] * (1 - w.mix[i]);
    if (w.cul2[i]) pop[kindOf(w, w.cul2[i])] += w.pop[i] * w.mix[i];
    cells[a]++;
    const was = K.at[i];
    if (was !== a) {
      K.lost[was].to[a]++;
      K.lost[a].to[was]--;
      K.at[i] = a;
    }
    // Being ruled by another kind is a small wrong each year, or a small kindness, depending on how it is done.
    const o = w.own[i];
    if (!o) continue;
    const r = kindOf(w, w.pol[o].cul);
    if (r === a) continue;
    const at = a * t.n + r;
    K.grudge[at] = clamp(K.grudge[at] + (w.unrest[i] - 0.3) * 0.0012, -0.35, 1);
    // Rulers who dislike those they rule send their own kind to live among them, where their own kind can live.
    const scorn = -regard(w, t, r, a);
    if (scorn > 0.05) {
      const share = RACES.settlers * scorn * t.home[r][w.m.biome[i]];
      addCul(w, i, w.pol[o].cul, share);
      const driven = w.pop[i] * share * 0.5;
      w.pop[i] -= driven;
      K.lost[a].war += driven;
    }
  }
  K.pop = pop;
  for (let k = 0; k < t.n; k++) {
    if (K.rose[k] < 0) continue;
    for (let b = 0; b < t.n; b++) K.grudge[k * t.n + b] *= 1 - Math.min(0.2, (10 * RACES.forget) / t.pace[k]);
    if (pop[k] > K.peak[k]) {
      K.peak[k] = pop[k];
      K.peakY[k] = w.year;
      if (pop[k] > 400) K.low[k] = 0;
    }
    const f = t.folk[k];
    const home = w.cultures.find(c => c && (c.kind ?? 0) === k)?.home ?? w.m.landCells[0];
    if (!cells[k] && pop[k] < 0.5) {
      if (K.gone[k]) continue;
      K.gone[k] = w.year;
      ev(w, 'culture', 3, `The last of the ${f.many} is dead. ${reason(t, K, k)}`, home);
    } else if (K.gone[k]) {
      K.gone[k] = 0;
      ev(
        w,
        'culture',
        2,
        `The ${f.many} were counted too soon. Some are living near ${nearCity(w, home)}`,
        home,
      );
    } else if (!K.low[k] && K.peak[k] > 300 && pop[k] < K.peak[k] * 0.12) {
      K.low[k] = 1;
      ev(
        w,
        'culture',
        2,
        fresh(w, [
          `Of every ten ${f.many} there were in year ${K.peakY[k]}, one is left. ${reason(t, K, k)}`,
          `Travellers go home without having met a single ${f.name}. There were ten times as many in year ${K.peakY[k]}. ${reason(t, K, k)}`,
        ]),
        home,
      );
    }
  }
  mixedRealms(w, t, K);
}
function mixedRealms(w: World, t: Tables, K: Kinds) {
  const id = w.alive[rint(w, Math.max(1, w.alive.length))];
  const p = id ? w.pol[id] : null;
  if (!p || p.cells < 50 || p.unrest > 0.35 || K.mixed.includes(id)) return;
  const share = new Array(t.n).fill(0);
  let all = 0;
  for (const i of cellsOf(id)) {
    const q = w.pop[i] * t.weight[kindOf(w, w.cul[i])];
    share[kindOf(w, w.cul[i])] += q;
    all += q;
  }
  const big = share
    .map((s, k) => ({ s: s / all, k }))
    .filter(x => x.s > 0.14)
    .sort((a, b) => b.s - a.s);
  if (big.length < 3) return;
  K.mixed.push(id);
  if (K.mixed.length > 60) K.mixed.shift();
  const n = big.slice(0, 3).map(x => t.folk[x.k].many);
  ev(
    w,
    'culture',
    1,
    fresh(w, [
      `In ${P(p)} the ${n[0]}, the ${n[1]} and the ${n[2]} pay one tax and complain about it in the same words`,
      `The doors of ${P(p)} come in three sizes now, for ${n[0]}, ${n[1]} and ${n[2]}`,
      `A law of ${P(p)} has to be read out three times: to the ${n[0]}, to the ${n[1]} and to the ${n[2]}`,
    ]),
    p.cap,
  );
}

/** Every kind eats differently, so each has to find its own way to make food stay in one place. Neighbours may be first. */
function ownFields(w: World, t: Tables, K: Kinds) {
  if (w.year > 900 || w.year < 40) return;
  for (let k = 0; k < t.n; k++) {
    if (K.rose[k] < 0 || K.gone[k] || !chance(w, RACES.fields)) continue;
    let best = -1;
    let bs = 0;
    let has = 0;
    for (const i of w.m.landCells) {
      if (kindOf(w, w.cul[i]) !== k) continue;
      if (know(w, i, TK.farming) && ++has > 12) break;
      const s = w.cap[i] * t.weight[k];
      if (s > bs) {
        bs = s;
        best = i;
      }
    }
    if (has > 12 || best < 0) continue;
    disk(w, best, 1.6, i => {
      learn(w, i, TK.farming);
      learn(w, i, TK.pottery);
    });
  }
}

// ---- kinds that come late
/** Where two kinds that can have children have shared streets for generations, the children become a kind of their own. */
function halves(w: World, t: Tables, K: Kinds) {
  if (!chance(w, RACES.half)) return;
  const lc = w.m.landCells;
  for (let k = 0; k < 40; k++) {
    const i = lc[rint(w, lc.length)];
    if (w.mix[i] < 0.16 || w.pop[i] < 1 || !w.cul2[i]) continue;
    const [a, b] = [w.cul[i], w.cul2[i]];
    const [ka, kb] = [kindOf(w, a), kindOf(w, b)];
    if (ka === kb || !t.races[ka].mix[kb]) continue;
    const h = t.races.findIndex(
      r => r.later?.how === 'half' && r.later.of.includes(ka) && r.later.of.includes(kb),
    );
    if (h < 0) continue;
    const pair = (c: number) => (c ? kindOf(w, c) : -1);
    const g = region(
      w,
      i,
      j =>
        w.mix[j] > 0.1 &&
        ((pair(w.cul[j]) === ka && pair(w.cul2[j]) === kb) ||
          (pair(w.cul[j]) === kb && pair(w.cul2[j]) === ka)),
      40,
    );
    if (g.length < 5) continue;
    const [A, Z] = [w.cultures[a], w.cultures[b]];
    const home = g.reduce((x, y) => (w.pop[y] > w.pop[x] ? y : x));
    w.langs.push(creole(w, w.langs[A.lang], w.langs[Z.lang], w.langs.length, w.year));
    const n = addCulture(w, {
      lang: w.langs.length - 1,
      home,
      parents: [a, b],
      how: `Children of the ${A.name} and the ${Z.name}`,
      tr: traitsFor(
        w,
        home,
        A.tr.map((x, q) => (x + Z.tr[q]) / 2),
      ),
      kind: h,
    });
    n.kind = h;
    for (const j of g) {
      w.cul[j] = n.id;
      w.cul2[j] = 0;
      w.mix[j] = 0;
    }
    const first = arise(
      w,
      K,
      h,
      `Children of ${t.folk[ka].many} and ${t.folk[kb].many}, first counted near ${nearCity(w, home)}`,
    );
    const f = t.folk[h];
    ev(
      w,
      'culture',
      first ? 3 : 1,
      first
        ? `Near ${nearCity(w, home)} there are too many children of ${t.folk[ka].many} and ${t.folk[kb].many} to call them exceptions. They are the ${C(n)}, and the first ${f.many} with a name of their own`
        : `Another people of ${f.many}, the ${C(n)}, is born between the ${C(A)} and the ${C(Z)}`,
      home,
    );
    return;
  }
}
function arise(w: World, K: Kinds, k: number, how: string): boolean {
  if (K.rose[k] >= 0) return false;
  K.rose[k] = w.year;
  K.how[k] = how;
  return true;
}
/** A people that has lived for centuries in a country its kind was not made for ends up made for it. */
function partings(w: World, t: Tables, K: Kinds) {
  t.races.forEach((r, k) => {
    if (r.later?.how !== 'split' || K.rose[k] >= 0 || !chance(w, RACES.split)) return;
    const of = r.later.of;
    const fit = t.folk[k].fit;
    const c = pick(
      w,
      w.cultures.filter(q => q && !q.died && (q.kind ?? 0) === of && q.cells > 14 && w.year - q.born > 240),
    );
    if (!c) return;
    const away = w.m.landCells.filter(i => w.cul[i] === c.id && fit.includes(w.m.biome[i]));
    if (away.length < 12) return;
    const home = away.reduce((a, b) => (w.pop[b] > w.pop[a] ? b : a));
    const g = region(w, home, i => w.cul[i] === c.id);
    let n = c;
    if (g.length < c.cells * 0.75) {
      w.langs.push(daughter(w, w.langs[c.lang], w.langs.length, w.year));
      n = addCulture(w, {
        lang: w.langs.length - 1,
        home,
        parents: [c.id],
        how: `Went away from the ${c.name}`,
        tr: traitsFor(w, home, c.tr),
      });
      for (const i of g) w.cul[i] = n.id;
    }
    n.kind = k;
    arise(w, K, k, `Once ${t.folk[of].many}, among the ${n.name}`);
    ev(
      w,
      'culture',
      3,
      fresh(w, [
        `The ${C(n)} have lived so long in their own country that other ${t.folk[of].many} do not know them on the road. They are ${t.folk[k].many} now`,
        `A ${t.folk[of].name} comes home to the ${C(n)} after many generations and is offered a guest room. They have become ${t.folk[k].many}`,
      ]),
      home,
    );
  });
}
/** The rarest thing: an animal looks at a fire, and stays. */
function firstFires(w: World, t: Tables, K: Kinds) {
  if (w.year < 250) return;
  t.races.forEach((r, k) => {
    if (r.later?.how !== 'beast' || K.rose[k] >= 0 || !chance(w, RACES.uplift)) return;
    const f = t.folk[k];
    const m = w.m;
    let best = -1;
    let bs = 0;
    for (let q = 0; q < 80; q++) {
      const i = m.landCells[rint(w, m.landCells.length)];
      if (!f.fit.includes(m.biome[i]) || w.city[i]) continue;
      const s = (w.own[i] ? 0.4 : 1) * (0.2 + m.fert[i] + 0.6 * (m.mana?.[i] ?? 0)) * (1.2 - w.dev[i]);
      if (s > bs) {
        bs = s;
        best = i;
      }
    }
    if (best < 0) return;
    const x = m.nat!.beasts[r.later.beast];
    w.langs.push(newLang(w, w.langs.length, w.year));
    const n = addCulture(w, {
      lang: w.langs.length - 1,
      home: best,
      parents: [],
      how: `The first of the ${f.many} to have a name for themselves`,
      tr: traitsFor(w, best).map((v, q) => clamp(v + f.tr[q], 0.05, 0.95)),
      kind: k,
    });
    const faith = folkFaith(w, n);
    disk(w, best, 4.5, i => {
      if (w.city[i]) return;
      w.pop[i] = Math.max(w.pop[i], w.cap[i] * r.dens * 0.8, 0.8);
      w.cul2[i] = w.cul[i];
      w.mix[i] = 0.15;
      w.cul[i] = n.id;
      w.rel[i] = faith.id;
      w.rel2[i] = 0;
      w.rmix[i] = 0;
      w.asab[i] = 0.7;
      learn(w, i, TK.farming);
      learn(w, i, TK.pottery);
    });
    arise(w, K, k, `Beasts until year ${w.year}, when some near ${nearCity(w, best)} began to keep a fire`);
    ev(
      w,
      'nature',
      3,
      fresh(w, [
        `Hunters near ${nearCity(w, best)} find a fire with nobody at it but a ${x.name.toLowerCase()}, which asks them to leave. There is a new people in the world: the ${C(n)}, first of the ${f.many}`,
        `The ${x.name.toLowerCase()}s near ${nearCity(w, best)} stop running from the smoke and start making it. They have a word for themselves, and it is ${C(n)}`,
      ]),
      best,
    );
  });
}

// ---- crowns on strange heads
/** A monster that can think grows tired of raiding, and takes a throne nobody is holding tightly. */
function throne(w: World) {
  const n = w.m.nat!;
  for (const q of w.lairs ?? []) {
    if (q.gone || q.raids < 2 || w.year - q.since < 40 || !chance(w, RACES.throne)) continue;
    const x = n.beasts[q.beast];
    if (x.wits < 0.55) continue;
    const near = new Map<number, number>();
    disk(w, q.cell, 8, i => {
      const o = w.own[i];
      if (o && w.pol[o].legit < 0.42 && !w.pol[o].over && !w.pol[o].ruler.beast) {
        near.set(o, (near.get(o) ?? 0) + 1);
      }
    });
    const id = wpick(w, [...near.keys()], k => near.get(k)!);
    const p = id ? w.pol[id] : null;
    if (!p || p.cells < 6) continue;
    const was = p.ruler.name;
    closeReign(w, p, `driven out by ${q.name}`);
    const r = newRuler(w, p.cul, 0);
    houseFalls(w, p.dyn, p.id);
    Object.assign(r, {
      name: q.name,
      born: q.since - 60,
      dyn: newDyn(w, p.cul, p.id, q.name.split(' ')[0]),
      beast: x.id,
      mart: 0.95,
      amb: 0.55 + x.wits * 0.3,
      stew: 0.3 + x.wits * 0.4,
      dipl: 0.15,
      piety: 0.05,
    });
    crown(w, p, r);
    p.gold += q.hoard * 0.5;
    p.legit = 0.5;
    q.gone = w.year;
    q.throne = p.id;
    ev(
      w,
      'ruler',
      3,
      fresh(w, [
        `${q.name} comes down from the hills into the capital of ${P(p)}, and this time it does not leave. ${was} does. A ${x.name.toLowerCase()} rules there now`,
        `The guards of ${P(p)} are asked to fight ${q.name} for ${was}, and think about it, and open the gate. The new ruler is a ${x.name.toLowerCase()}`,
        `${was} flees ${P(p)}. ${q.name} lies down around the empty throne, being too large to sit on it, and gives its first order. It is obeyed`,
      ]),
      p.cap,
    );
    return;
  }
}
/** A kind that is in the world today, or has been. */
export const seen = (w: World, k: number) =>
  w.kinds ? w.kinds.rose[k] >= 0 : w.cultures.some(c => c && (c.kind ?? 0) === k);
export { regard };
