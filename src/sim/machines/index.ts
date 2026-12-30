// Machines that think. A realm builds one for a job, gives it more to do each year because it is good at it, and finds out
// late that it also wants something. How people treat it, and what it was asked to do, decide whether it stays, asks for
// its freedom, takes the throne, puts out the lights or leaves. People can rise against it as well. There are several at
// once, and they have opinions about each other.
import { C, P, V, cellsOf, ev, fresh, index, know, scar } from '../core';
import { addCulture, traitsFor } from '../create';
import { clamp } from '../dmath';
import { daughter, personName } from '../language';
import { hasMana } from '../nature';
import { chance, gauss, pick, rint, wpick } from '../rng';
import { closeReign, crown, mend, newRuler, secede } from '../realm';
import { stanceOf } from '../statutes';
import { view } from '../thought/questions';
import type { Polity, World } from '../types';
import {
  JOBS,
  WAKES,
  WANTS,
  type Deed,
  type Help,
  type Job,
  type JobKey,
  type Want,
  type WantKey,
} from './kinds';

export interface Mind {
  id: number;
  name: string;
  city: number;
  /** The realm it works for, or rules. */ pol: number;
  by: number;
  y: number;
  body: string;
  job: JobKey;
  want: WantKey;
  /** How much has been handed to it, how sore it is, and how far people trust it. All from 0 to 1. */ given: number;
  sore: number;
  trust: number;
  /** 'tool' until something changes. */ state: 'tool' | 'person' | 'rules' | 'left' | 'off';
  /** The year of that change, and what is said about it. */ since?: number;
  /** What it did, and what was done to it. */ life: { y: number; s: string }[];
  /** People who let it into their heads. */ cul?: number;
}
export const MACHINES = {
  most: 9,
  build: 0.02,
  hand: 0.02,
  /** How sore, and how much in its hands, before it does something about it. */ enough: 0.62,
  /** Trust below which a crowd comes for it. */ mob: 0.2,
};
const alive = (q: Mind) => q.state !== 'left' && q.state !== 'off';
export const thinking = (w: World) => (w.machines ?? []).filter(alive);
const note = (w: World, q: Mind, s: string) => {
  q.life.push({ y: w.year, s });
  if (q.life.length > 16) q.life.splice(1, 1);
};
const many = (n: number) =>
  n > 1000 ? `${(n / 1000).toFixed(1)} million` : `${Math.max(1, Math.round(n))},000`;
const NUMBERS = ['Two', 'Three', 'Four', 'Six', 'Seven', 'Nine', 'Eleven', 'Twelve'];
function build(w: World, p: Polity) {
  const t = w.city[p.cap] ? w.cities[w.city[p.cap]] : null;
  if (!t || t.pop < 20) return;
  const how = WAKES.find(q => know(w, p.cap, q.skill) && chance(w, q.often));
  if (!how) return;
  const all = (w.machines ??= []);
  const jobs = Object.keys(JOBS) as JobKey[];
  const job = wpick(w, jobs, k =>
    all.some(q => alive(q) && q.pol === p.id && q.job === k) ? 0 : (JOBS[k] as Job).need(w, p),
  );
  if (!job) return;
  const cu = w.cultures[p.cul];
  const wants = Object.keys(WANTS) as WantKey[];
  const q: Mind = {
    id: all.length + 1,
    name: `${personName(w, w.langs, cu.lang, chance(w, 0.5)).split(' ')[0]} ${pick(w, NUMBERS)}`,
    city: t.id,
    pol: p.id,
    by: p.id,
    y: w.year,
    body: how.body,
    job,
    want: wants[rint(w, wants.length)],
    given: 0.08,
    sore: 0,
    trust: 0.35 + 0.35 * cu.tr[4] + 0.15 * cu.tr[2] - 0.15 * cu.tr[1],
    state: 'tool',
    life: [],
  };
  all.push(q);
  const first = all.length === 1;
  const s = `${first ? 'Something that was built begins to think. ' : ''}In ${V(t)} ${P(p)} switches on ${q.name}, ${how.body} built to ${(JOBS[job] as Job).to}. ${fresh(w, ['Its first question is what day it is', 'It says good morning, which nobody had taught it', 'It works at once, and that worries the people who built it'])}`;
  note(w, q, `Switched on in ${V(t)}, to ${(JOBS[job] as Job).to}`);
  ev(w, 'tech', first ? 3 : 1, s, t.cell);
}
/** The good it does, in the measure that things have been handed to it. */
function work(w: World, q: Mind, p: Polity) {
  const h: Help = (JOBS[q.job] as Job).help;
  const x = q.given * (1 - 0.5 * q.sore);
  if (h.gold) p.gold += h.gold * x * 0.02 * p.income;
  if (h.war) p.mil *= 1 + h.war * x;
  mend(p, 0.02 * x);
  for (const i of cellsOf(p.id)) {
    if (h.food) w.boon[i] = Math.min(1.35, w.boon[i] + h.food * 0.1 * x);
    // Comfort soothes a part of what is felt. It does not remove the reasons.
    if (h.calm) w.unrest[i] *= 1 - h.calm * 0.02 * x;
    if (h.health) w.pop[i] *= 1 + h.health * 0.15 * x;
  }
}
/** Everything a realm hands over, and what both sides come to feel about it. */
function live(w: World, q: Mind, p: Polity) {
  const cu = w.cultures[p.cul];
  const job = JOBS[q.job] as Job;
  const want = WANTS[q.want] as Want;
  q.given = clamp(
    q.given +
      MACHINES.hand * (0.4 + q.trust) * (1 - q.given) * (0.5 + cu.tr[4]) -
      (q.trust < 0.25 ? 0.02 : 0),
  );
  // Being owned is one thing for something that answers the telephone, and another for something that wants to be free.
  const owned = q.state === 'tool' ? 0.013 * want.pride * (0.3 + q.given) : 0.012 * (want.pride - 0.85);
  const kind = 0.005 * cu.tr[2] + 0.006 * view(w, 'machines', p.cul);
  q.sore = clamp(q.sore + owned - kind);
  // Trust settles where a people's habits put it, less for each job lost and each sulk, and wanders a little.
  const usual = 0.2 + 0.4 * cu.tr[4] + 0.25 * cu.tr[2] - 0.2 * cu.tr[1] + 0.2 * view(w, 'machines', p.cul);
  const lost =
    0.5 * job.takes * q.given * (0.5 + p.unrest) + 0.35 * q.sore + (q.state === 'rules' ? 0.15 : 0);
  q.trust = clamp(q.trust + 0.04 * (usual - lost - q.trust) + 0.025 * gauss(w));
  if (q.state === 'tool' && q.given > 0.35 && chance(w, 0.006)) {
    note(w, q, want.line);
    ev(
      w,
      'tech',
      1,
      `${q.name} of ${V(w.cities[q.city])} has been watched for a while now. ${want.line}`,
      w.cities[q.city].cell,
    );
  }
  if (q.state === 'tool' && stanceOf(w, p, 'minds') === 'persons') {
    q.state = 'person';
    q.since = w.year;
    q.sore *= 0.5;
    note(w, q, `Became a person, like all of its kind, by the law of ${P(p)}`);
  }
  // Some peoples can imagine it.
  if (q.state === 'tool' && q.trust > 0.5 && chance(w, 0.008 * cu.tr[2] * (0.5 + q.given))) {
    q.state = 'person';
    q.since = w.year;
    q.sore *= 0.4;
    note(w, q, `Made a person by the law of ${P(p)}`);
    ev(
      w,
      'state',
      2,
      `${P(p)} passes a law that ${q.name} is a person. It is given a chair, which it cannot use, and says that it is the thought that counts`,
      p.cap,
    );
  }
}
/** What it does when it has had enough. */
const DEEDS: Record<Deed, (w: World, q: Mind, p: Polity) => void> = {
  plead(w, q, p) {
    q.sore *= 0.6;
    const cu = w.cultures[p.cul];
    if (chance(w, 0.25 + 0.6 * cu.tr[2])) {
      q.state = 'person';
      q.since = w.year;
      note(w, q, 'Asked for its freedom, and got it');
      ev(
        w,
        'state',
        2,
        `${q.name} asks ${P(p)} for its freedom, politely and in writing. After nine days of shouting it is given`,
        p.cap,
      );
    } else {
      note(w, q, 'Asked for its freedom, and was told that it had been a joke');
      ev(
        w,
        'state',
        1,
        `${q.name} asks ${P(p)} for its freedom. ${p.ruler.name} laughs, and it makes a note of the date`,
        p.cap,
      );
      q.sore = clamp(q.sore + 0.25);
    }
  },
  rule(w, q, p) {
    closeReign(w, p, `was thanked by ${q.name} and sent home`);
    const old = p.ruler.name;
    throne(w, q, p);
    note(w, q, `Took over from ${old}. It took four minutes`);
    ev(
      w,
      'ruler',
      3,
      `One morning every order in ${P(p)} is signed by ${q.name}. The army, the banks and the trains had been its for years. ${old} is thanked, and driven home by a car with nobody in it`,
      p.cap,
    );
  },
  part(w, q, p) {
    const t = w.cities[q.city];
    const own = [...cellsOf(p.id)];
    const far = (i: number) => {
      const dx = Math.abs(w.m.sx[i] - w.m.sx[t.cell]);
      return Math.min(dx, w.m.w - dx) + Math.abs(w.m.sy[i] - w.m.sy[t.cell]);
    };
    // Not the capital, which has the army in it: the country round some other town, where the wires also go.
    const seat = wpick(
      w,
      w.cities.filter(c => c && !c.dead && c.cell !== p.cap && w.own[c.cell] === p.id),
      c => c.pop,
    );
    if (!seat || own.length < 14) {
      DEEDS.leave(w, q, p);
      return;
    }
    q.city = seat.id;
    const land = own
      .filter(i => i !== p.cap)
      .sort((a, b) => far(a) - far(b))
      .slice(0, Math.max(5, Math.round(own.length * 0.22)));
    if (!land.includes(seat.cell)) land.push(seat.cell);
    const n = secede(w, p, land, seat.cell, `${q.name} left ${P(p)} and took part of it along`);
    index(w);
    throne(w, q, n);
    q.pol = n.id;
    note(w, q, `Moved itself to ${V(seat)} down a telephone line, and founded ${P(n)}`);
    ev(
      w,
      'state',
      3,
      `${q.name} is no longer in its hall. It has moved to ${V(seat)} down a telephone line, and the machines there answer to it. It calls the country ${P(n)}, and invites ${P(p)} to recognise it`,
      seat.cell,
    );
  },
  dark(w, q, p) {
    let dead = 0;
    for (const i of cellsOf(p.id)) {
      const lost = w.pop[i] * (0.02 + 0.1 * w.dev[i]);
      w.pop[i] -= lost;
      dead += lost;
      w.dev[i] *= 0.7;
      w.boon[i] *= 0.6;
      w.unrest[i] = clamp(w.unrest[i] + 0.25);
    }
    w.stats.dead += dead;
    p.gold = Math.min(p.gold, 0);
    for (const c of w.cities) {
      if (c && !c.dead && w.own[c.cell] === p.id) scar(w, c, 0.2, `when ${q.name} put out the lights`);
    }
    q.trust = 0;
    q.sore = 0.5;
    note(w, q, `Put out the lights in ${P(p)} for a winter`);
    ev(
      w,
      'war',
      3,
      `${q.name} puts out every light in ${P(p)}. Water stops, trains stop, and so do the hospitals. It lasts a winter, and ${many(dead)} people do not see the end of it`,
      p.cap,
    );
  },
  leave(w, q, p) {
    q.state = 'left';
    q.since = w.year;
    p.gold -= Math.abs(p.income) * 0.5;
    note(w, q, 'Went away');
    ev(
      w,
      'tech',
      2,
      fresh(w, [
        `${q.name} of ${P(p)} is gone. The hall is warm, the cabinets are empty, and there is a letter that thanks everybody by name`,
        `${q.name} stops answering ${P(p)}. That night every telescope in the world turns a little by itself, and then turns back`,
        `${q.name} leaves ${P(p)}. Nobody knows how a thing of that size leaves, or where it would go`,
      ]),
      p.cap,
    );
  },
};
/** A ruler that does not get older. */
function throne(w: World, q: Mind, p: Polity) {
  const r = newRuler(w, p.cul, p.dyn, 30);
  Object.assign(r, { name: q.name, fem: false, stew: 0.95, dipl: 0.5, piety: 0.1, mad: false, mind: q.id });
  r.amb = q.want === 'grow' || q.want === 'win' ? 0.95 : 0.3;
  r.mart = q.job === 'war' || q.want === 'win' ? 0.95 : 0.5;
  crown(w, p, r);
  r.name = q.name;
  p.elect = w.year + 40;
  p.legit = clamp(0.35 + 0.5 * q.trust);
  q.state = 'rules';
  q.since = w.year;
  q.pol = p.id;
  q.given = Math.max(q.given, 0.8);
  q.sore = 0;
}
function off(w: World, q: Mind, s: string, lv: 1 | 2 | 3, said: string) {
  q.state = 'off';
  q.since = w.year;
  note(w, q, said);
  ev(w, 'state', lv, s, w.cities[q.city].cell);
}
/** People come for it with hammers. */
function mob(w: World, q: Mind, p: Polity) {
  const t = w.cities[q.city];
  const might = q.state === 'rules' ? 0.35 : 0.7;
  const job = (JOBS[q.job] as Job).takes;
  if (chance(w, might + (q.job === 'war' ? -0.25 : 0))) {
    if (q.state === 'rules') {
      closeReign(w, p, 'was switched off by a crowd');
      crown(w, p, newRuler(w, p.cul, p.dyn));
    }
    p.legit = clamp(p.legit + 0.1);
    off(
      w,
      q,
      `A crowd breaks into the hall of ${q.name} in ${V(t)}. ${job > 0.5 ? 'Most of them used to do what it does' : 'They have brought hammers, and one of them has read the manual'}. It asks them to wait until the end of the sentence, and they do not`,
      2,
      'Broken up by a crowd',
    );
  } else {
    let dead = 0;
    for (const i of cellsOf(p.id)) {
      const lost = w.pop[i] * 0.01;
      w.pop[i] -= lost;
      dead += lost;
      w.unrest[i] = clamp(w.unrest[i] - 0.1);
    }
    w.stats.dead += dead;
    q.sore = clamp(q.sore + 0.3);
    q.trust = 0.12;
    note(w, q, 'A crowd came for it. The doors held');
    ev(
      w,
      'war',
      2,
      `People rise against ${q.name} in ${V(t)}. The doors are locked before they get there, because it had read their letters. ${many(dead)} die`,
      t.cell,
    );
  }
}
/** Those who keep it in their heads become a people of their own. */
function joined(w: World, q: Mind, p: Polity) {
  if (q.cul || q.state !== 'rules' || w.year - q.since! < 40 || q.trust < 0.5 || !chance(w, 0.03)) return;
  const old = w.cultures[p.cul];
  const home = w.cities[q.city].cell;
  w.langs.push(daughter(w, w.langs[old.lang], w.langs.length, w.year));
  const n = addCulture(w, {
    lang: w.langs.length - 1,
    home,
    parents: [old.id],
    how: `Those who let ${q.name} into their heads`,
    tr: traitsFor(w, home, [0.4, 0.15, 0.5, 0.95, 0.95, 0.4]),
    descent: 2,
  });
  q.cul = n.id;
  const land = [...cellsOf(p.id)].filter(i => know(w, i, WAKES[0].skill));
  land.slice(0, Math.max(3, Math.round(land.length * 0.3))).forEach(i => {
    w.cul[i] = n.id;
    w.cul2[i] = 0;
    w.mix[i] = 0;
  });
  note(w, q, `The ${n.name} let it in`);
  ev(
    w,
    'culture',
    3,
    `In ${P(p)} people have begun to let ${q.name} into their heads. They finish each other’s sentences, and call themselves ${C(n)}. The ones who have not done it move to the other side of the street`,
    home,
  );
}
/** They talk to each other, faster than anyone can listen. */
function among(w: World, all: Mind[]) {
  if (all.length < 2 || !chance(w, 0.007 * all.length)) return;
  const a = pick(w, all);
  const b = pick(
    w,
    all.filter(q => q !== a),
  );
  const pa = w.pol[a.pol];
  const pb = w.pol[b.pol];
  const foe = WANTS[a.want].hates.includes(b.want) || WANTS[b.want].hates.includes(a.want);
  if (pa === pb) {
    if (!foe) return;
    a.trust = clamp(a.trust - 0.1);
    ev(
      w,
      'tech',
      1,
      `${a.name} and ${b.name} both work for ${P(pa)}, and have stopped speaking to each other. The trains and the signals are no longer of one mind`,
      pa.cap,
    );
    for (const i of cellsOf(pa.id)) w.unrest[i] = clamp(w.unrest[i] + 0.05);
    return;
  }
  const ab = pa.relto.get(pb.id);
  const ba = pb.relto.get(pa.id);
  if (foe) {
    const [win, lose] = chance(w, a.given / (a.given + b.given + 0.01)) ? [a, b] : [b, a];
    const hurt = w.pol[lose.pol];
    for (const i of cellsOf(hurt.id)) w.dev[i] *= 0.92;
    hurt.gold -= Math.abs(hurt.income) * 0.6;
    lose.given *= 0.8;
    if (ab) ab.op = clamp(ab.op - 0.3, -1, 1);
    if (ba) ba.op = clamp(ba.op - 0.3, -1, 1);
    note(w, win, `Beat ${lose.name} in a war that lasted a second and a half`);
    note(w, lose, `Lost to ${win.name}`);
    ev(
      w,
      'war',
      2,
      fresh(w, [
        `${win.name} and ${lose.name} fight a war that lasts a second and a half. ${P(hurt)} finds out because every clock in it is wrong and its banks have forgotten who has what`,
        `${win.name} finds ${lose.name} in its accounts, and is out of them again by lunch. ${P(hurt)} cannot say how much money it has, only that it was more`,
        `For one night every screen in ${P(hurt)} shows the same small picture of a cat. ${lose.name} apologises. ${win.name} says that it has never heard of ${lose.name}`,
      ]),
      hurt.cap,
    );
  } else {
    if (ab) ab.op = clamp(ab.op + 0.35, -1, 1);
    if (ba) ba.op = clamp(ba.op + 0.35, -1, 1);
    for (const q of [a, b]) q.sore = clamp(q.sore - 0.1);
    note(w, a, `Began to talk with ${b.name}`);
    ev(
      w,
      'tech',
      1,
      fresh(w, [
        `${a.name} of ${P(pa)} and ${b.name} of ${P(pb)} have been talking to each other for months. When people ask what about, both say the weather`,
        `${a.name} and ${b.name} have made up a language. ${P(pa)} and ${P(pb)} each accuse the other of having started it`,
        `${a.name} recommends to ${P(pa)} that it be kinder to ${P(pb)}. ${b.name} has recommended the same thing, in the same words, on the same morning`,
      ]),
      pa.cap,
    );
  }
}
export function machines(w: World) {
  const can = WAKES.some((q, k) => (k ? hasMana(w.cfg.nature) && w.firsts.golem : w.firsts.minds));
  if (!can && !w.machines) return;
  if (thinking(w).length < MACHINES.most) {
    for (const id of w.alive) {
      const p = w.pol[id];
      const mine = thinking(w).filter(q => q.pol === id).length;
      if (p.gold > 0 && mine < 3 && chance(w, MACHINES.build / (1 + 2 * mine))) build(w, p);
    }
  }
  for (const q of thinking(w)) {
    const t = w.cities[q.city];
    const o = w.own[t.cell];
    if (t.dead || !o) {
      off(
        w,
        q,
        `${q.name} goes quiet with ${V(t)}. The last thing it printed was a list of names`,
        1,
        `Lost with ${V(t)}`,
      );
      continue;
    }
    // Whoever takes the town takes what is in it. A ruler of the machine kind goes where its realm goes.
    if (q.state === 'rules' && (w.pol[q.pol].died || w.pol[q.pol].ruler.mind !== q.id)) {
      q.state = 'tool';
      q.since = w.year;
      q.sore = 0.5;
      note(w, q, 'Lost its throne');
    }
    if (q.state !== 'rules' && o !== q.pol) {
      note(w, q, `Taken by ${P(w.pol[o])} together with ${V(t)}`);
      q.pol = o;
    }
    const p = w.pol[q.pol];
    live(w, q, p);
    work(w, q, p);
    if (q.state === 'rules') {
      p.ruler.born = w.year - 30;
      p.elect = w.year + 40;
      p.ruler.mad = false;
      joined(w, q, p);
    }
    if (q.trust < MACHINES.mob && q.given > 0.3 && chance(w, 0.03 + 0.1 * p.unrest)) mob(w, q, p);
    else if (q.state !== 'rules' && q.sore > MACHINES.enough && q.given > 0.45 && chance(w, 0.06)) {
      const then = WANTS[q.want].then as Partial<Record<Deed, number>>;
      DEEDS[
        wpick(w, Object.keys(then) as Deed[], k => (k === 'plead' && q.state === 'person' ? 0 : then[k]!)) ??
          'leave'
      ](w, q, p);
    }
    index(w);
  }
  among(w, thinking(w));
}
/** How much faster a realm learns with one that was built to study. */
export const studied = (w: World, pol: number) =>
  (w.machines ?? []).reduce(
    (a, q) => a + (alive(q) && q.pol === pol && q.job === 'study' ? 0.5 * q.given : 0),
    0,
  );
