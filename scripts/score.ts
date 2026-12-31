// Runs worlds for thousands of years and gives each a score, so that nobody has to read their histories.
// Usage: npx tsx scripts/score.ts [seeds=1-4] [years=3000] [natures=earth] [law.number=value …] [teller=playwright] [--why "what changed"] [--save file] [--against file]
import { MAPS } from './setup';
import { fork } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { cleanTeller } from '../src/sim/tellers';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';
import { drama, DRAMA, measure, note, openDiary, portrait, variety, type Drama } from './score/drama';
import { begin, close, EVERY, read } from './score/ledger';
import { ASIDE, grade, METRICS } from './score/metrics';
import { keep } from './score/history';
import { badNews, contradictions, runaway, sizes } from './score/nonsense';

export interface Card {
  name: string;
  /** Mean of the grades, 0 to 100, less 4 for each kind of nonsense. */ score: number;
  grades: Record<string, { v: number; g: number }>;
  /** Numbers that are shown and not graded. */ aside?: Record<string, number>;
  nonsense: Record<string, { n: number; example: string }>;
  runaway: string[];
  /** Is it a story, and is it another one than the next? Not part of the score. See drama.ts. */ drama?: Drama;
  portrait?: number[];
  ms: number;
}
function judge(seed: number, nature: string, years: number, rules: Record<string, number>): Card {
  const cfg: MapConfig = { seed, ...MAPS.score };
  const { teller, ...numbers } = rules as Record<string, unknown>;
  if (teller) cfg.teller = cleanTeller(teller);
  if (nature !== 'earth') cfg.nature = nature as MapConfig['nature'];
  const w = createWorld(cfg);
  if (Object.keys(numbers).length) w.rules = { ...w.rules, ...(numbers as Record<string, number>) };
  const l = begin();
  const diary = openDiary();
  const nonsense: Card['nonsense'] = {};
  const tell = (what: string, example: string) => {
    const it = (nonsense[what] ??= { n: 0, example: `${w.year}: ${example}` });
    it.n++;
  };
  const marks: Record<string, number>[] = [];
  const t = performance.now();
  while (w.year < years) {
    step(w);
    for (const e of w.out) {
      badNews(w, e, tell);
      note(diary, e);
    }
    w.out.length = 0;
    if (w.year % EVERY === 0) {
      read(w, l);
      measure(diary, w);
    }
    if (w.year % 20 === 0) contradictions(w, tell);
    if (w.year % Math.floor(years / 6) === 0) marks.push(sizes(w));
  }
  const ms = (performance.now() - t) / years;
  close(w, l);
  const grades: Card['grades'] = {};
  let [sum, weight] = [0, 0];
  for (const m of METRICS) {
    if (m.earthly && nature !== 'earth') continue;
    const g = grade(m, l);
    if (!g) continue;
    grades[m.key] = g;
    sum += g.g * (m.weight ?? 1);
    weight += m.weight ?? 1;
  }
  // The first engines multiply smoke, towns and coins for a few centuries. That is history. Later it is a mistake.
  const calm = (l.firsts.steam ?? -Infinity) + (2 * years) / 6 < years;
  const wild = calm ? runaway(marks) : [];
  const score = (100 * sum) / weight - 4 * (Object.keys(nonsense).length + wild.length);
  return {
    name: `${nature} ${seed}`,
    score,
    grades,
    aside: Object.fromEntries(ASIDE.map(m => [m.key, m.of(l)])),
    nonsense,
    runaway: wild,
    drama: drama(diary, years),
    portrait: portrait(l, years),
    ms,
  };
}
/** Judges many worlds at once, one process each. */
export function judgeAll(
  jobs: [seed: number, nature: string][],
  years: number,
  rules: Record<string, number>,
  atOnce = 4,
): Promise<Card[]> {
  const cards: Card[] = [];
  const todo = [...jobs];
  return new Promise(done => {
    let open = 0;
    const next = () => {
      const job = todo.shift();
      if (!job) {
        if (!open) done(cards.sort((a, b) => a.name.localeCompare(b.name)));
        return;
      }
      open++;
      const child = fork(
        new URL(import.meta.url).pathname,
        [String(job[0]), String(years), job[1], JSON.stringify(rules)],
        { execArgv: process.execArgv },
      );
      child.on('message', x => cards.push(x as Card));
      child.on('exit', code => {
        if (code) console.log(`${job[1]} ${job[0]} stopped with an error (${code})`);
        open--;
        next();
      });
    };
    for (let i = 0; i < Math.min(atOnce, jobs.length); i++) next();
  });
}
/** The worlds of an earlier run, from a file of --save or from the folder `scores`. */
function cardsIn(file: string): Card[] {
  const all = JSON.parse(readFileSync(file, 'utf8')) as Card[] | { cards: Card[] };
  return Array.isArray(all) ? all : all.cards;
}
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
function print(cards: Card[], old?: Card[]) {
  const was = (key: string) => (old ? mean(old.flatMap(c => c.grades[key]?.g ?? [])) : NaN);
  console.log(cards.map(c => `${c.name}: ${c.score.toFixed(0)}  (${c.ms.toFixed(0)} ms a year)`).join('\n'));
  console.log('\ngrade  mean     each world                      good range   what');
  for (const m of METRICS) {
    const got = cards.flatMap(c => c.grades[m.key] ?? []);
    if (!got.length) continue;
    const g = mean(got.map(q => q.g));
    const change = old && Math.abs(g - was(m.key)) > 0.04 ? ` (was ${was(m.key).toFixed(2)})` : '';
    const f = (v: number) => (Math.abs(v) < 10 ? v.toFixed(2) : v.toFixed(0));
    console.log(
      `${g < 0.75 ? '!' : ' '} ${g.toFixed(2)} ${f(mean(got.map(q => q.v))).padStart(7)}   ${got
        .map(q => f(q.v))
        .join(' ')
        .padEnd(30)}  ${`${m.range[1]} to ${m.range[2]}`.padEnd(12)} ${m.key}: ${m.says}${change}`,
    );
  }
  console.log('\nNot graded:');
  for (const m of ASIDE) {
    const [now, then] = [cards, old ?? []].map(a => a.flatMap(c => c.aside?.[m.key] ?? []));
    const f = (v: number) => v.toFixed(Math.abs(v) < 10 ? 1 : 0);
    console.log(
      `       ${f(mean(now)).padStart(7)}   ${now.map(f).join(' ').padEnd(30)}  ${m.key}: ${m.says}${then.length ? ` (was ${f(mean(then))})` : ''}`,
    );
  }
  const all = new Map<string, { n: number; worlds: number; example: string }>();
  for (const c of cards) {
    for (const [what, q] of Object.entries(c.nonsense)) {
      const it = all.get(what) ?? { n: 0, worlds: 0, example: q.example };
      all.set(what, { ...it, n: it.n + q.n, worlds: it.worlds + 1 });
    }
  }
  if (all.size) console.log('\nCannot be:');
  for (const [what, q] of all) console.log(`  ${what}: ${q.n} times in ${q.worlds} worlds. ${q.example}`);
  for (const c of cards) for (const r of c.runaway) console.log(`  runs away in ${c.name}: ${r}`);
  const [now, then] = [cards, old ?? []].map(a => a.filter(c => c.drama && c.portrait));
  console.log('\nIs it a story? Not part of the score. When these get worse, the game gets bland.');
  for (const d of DRAMA) {
    const [v, u] = [now, then].map(a => mean(a.map(c => c.drama![d.key])));
    const dull = then.length && (d.dull === 'low' ? v < u * 0.75 : v > u * 1.33);
    console.log(
      `${dull ? '!' : ' '} ${v.toFixed(2).padStart(7)}${then.length ? ` (was ${u.toFixed(2)})` : ''}  ${d.says}`,
    );
  }
  const [v, u] = [now, then].map(a => variety(a.map(c => c.portrait!)));
  console.log(
    `${then.length && v < u * 0.85 ? '!' : ' '} ${v.toFixed(2).padStart(7)}${then.length ? ` (was ${u.toFixed(2)})` : ''}  how far apart two worlds are`,
  );
  console.log(
    `\nScore ${mean(cards.map(c => c.score)).toFixed(1)}${old ? `, was ${mean(old.map(c => c.score)).toFixed(1)}` : ''}`,
  );
}
if (process.send) {
  const [seed, years, nature, rules] = process.argv.slice(2);
  process.send(judge(+seed, nature, +years, JSON.parse(rules)));
} else if (process.argv[1]?.endsWith('score.ts')) {
  const args = process.argv.slice(2);
  const option = (name: string) => {
    const at = args.indexOf(name);
    return at < 0 ? undefined : args.splice(at, 2)[1];
  };
  const [save, against, why] = [option('--save'), option('--against'), option('--why')];
  const rules = Object.fromEntries(
    args
      .filter(a => a.includes('='))
      .map(a => [a.split('=')[0], a.startsWith('teller=') ? a.split('=')[1] : +a.split('=')[1]]),
  ) as Record<string, number>;
  const [seeds = '1-4', years = '3000', natures = 'earth'] = args.filter(a => !a.includes('='));
  const [from, to = from] = seeds.split('-').map(Number);
  const jobs = natures
    .split(',')
    .flatMap(n => Array.from({ length: to - from + 1 }, (_, i) => [from + i, n] as [number, string]));
  const cards = await judgeAll(jobs, +years, rules);
  print(cards, against ? cardsIn(against) : undefined);
  if (save) writeFileSync(save, JSON.stringify(cards));
  // Every result stays in the repo, see scores/README.md.
  keep(cards, +years, rules, why);
}
