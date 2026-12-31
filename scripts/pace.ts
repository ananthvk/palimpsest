// Is the Pantheon good to play? Not realism but pace: how often something asks for an answer, how long the empty stretches
// are, whether the lead changes, whether somebody who was behind can still win, and whether playing well matters.
// Usage: npx tsx scripts/pace.ts [seeds=1-4] [bots=passive,smart+] [bend=1, or 0 for the game without its bends]
import { keepPrinted } from './score/history';
import { fork } from 'node:child_process';
import { index } from '../src/sim/core';
import { createWorld } from '../src/sim/create';
import { PAN_FIRST, choosePeople, openPantheon } from '../src/sim/pantheon';
import { step } from '../src/sim/step';
import { playYear, type Bot } from './play/bot';

if (!process.send) keepPrinted('pace', `How fast a Pantheon game goes: ${process.argv.slice(2).join(' ')}`);

interface Game {
  bot: Bot;
  seed: number;
  won: boolean;
  years: number;
  /** Prayers and offers, in a century. */ asks: number;
  /** The longest time with nothing to answer. */ idle: number;
  /** How often another god led, in a century. */ leads: number;
  /** The winner was in the lower half of heaven at half time. */ upset: boolean;
  /** Souls of the first god at its worst after half time, against the end. */ share: number;
  casts: number;
}
function game(seed: number, bot: Bot, bend: boolean): Game {
  const w = createWorld({ seed, w: 116, h: 74, shape: 'continents', land: 0.38 });
  while (w.year < PAN_FIRST) {
    step(w);
    w.out.length = 0;
  }
  openPantheon(w, 1.1);
  if (!bend) delete w.bend;
  index(w);
  choosePeople(w, w.pan!.cands[0], '');
  const pan = w.pan!;
  const seen = new Set<string>();
  const first = w.year;
  let [idle, since, leads, leader, casts] = [0, w.year, 0, -1, 0];
  while (pan.phase === 'live') {
    step(w);
    w.out.length = 0;
    const open = pan.prayers!.length > 0 || !!pan.offer;
    for (const q of pan.prayers!) seen.add(`p${q.id}`);
    if (pan.offer) seen.add(`o${pan.offer.until}`);
    if (open) since = w.year;
    idle = Math.max(idle, w.year - since);
    const top = pan.gods.reduce((a, b) => (b.share > a.share ? b : a)).id;
    if (top !== leader) {
      leads++;
      leader = top;
    }
    casts += playYear(w, bot);
  }
  const years = w.year - first;
  const half = pan.hist[Math.floor(pan.hist.length / 2)] ?? [];
  const last = pan.gods.reduce((a, b) => (b.share > a.share ? b : a));
  const rank = half.filter(s => s > half[last.id - 1]).length;
  return { bot, seed, won: pan.phase === 'won', years, asks: (100 * seen.size) / years, idle, leads: (100 * leads) / years, upset: rank >= pan.gods.length / 2, share: pan.gods[0].share, casts: (100 * casts) / years };
}
if (process.send) {
  const [seed, bot, bend] = process.argv.slice(2);
  process.send(game(+seed, bot as Bot, bend !== '0'));
} else {
  const [seeds = '1-4', bots = 'passive,smart+', bend = '1'] = process.argv.slice(2);
  const [from, to = from] = seeds.split('-').map(Number);
  const jobs = bots.split(',').flatMap(b => Array.from({ length: to - from + 1 }, (_, i) => [String(from + i), b, bend]));
  const done: Game[] = [];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const child = fork(new URL(import.meta.url).pathname, job, { execArgv: process.execArgv });
        await new Promise<void>(r => {
          child.on('message', x => done.push(x as Game));
          child.on('exit', () => r());
        });
      }
    }),
  );
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
  for (const b of bots.split(',')) {
    const g = done.filter(x => x.bot === b);
    const f = (k: 'years' | 'asks' | 'idle' | 'leads' | 'share' | 'casts') => mean(g.map(x => x[k]));
    console.log(`${b.padEnd(8)} won ${g.filter(x => x.won).length} of ${g.length}, ${f('years').toFixed(0)} years, ${f('asks').toFixed(1)} asks a century, ${f('idle').toFixed(0)} years without any at worst, lead changes ${f('leads').toFixed(2)} a century, upsets ${g.filter(x => x.upset).length}, souls at the end ${(100 * f('share')).toFixed(0)}%, miracles ${f('casts').toFixed(1)} a century`);
  }
}
