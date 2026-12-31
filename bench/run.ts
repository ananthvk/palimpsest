// Runs a fixed benchmark, keeps every number, and says whether the last change made the worlds better or worse.
// Usage: npm run bench -- [--level fast|normal|deep] [--suite v1] [--why "what changed"] [--accept "why a worse result is fine"] [--again] [--page] [--seal]
//   --level   fast: a minute, only looks for what is broken, keeps nothing. normal: 30 seeds, each held against itself.
//             deep: 80 other worlds, some of 6,000 years. Normal is usual
//   --accept  marks the latest run as good although it was worse, so that later runs are held against it
//   --again   measures although this very simulation has been measured already
//   --page    only writes the page again
//   --seal    closes a new suite. Refused once it has runs
// Ends with an error when the result is worse or broken, so that a machine can tell.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { compare } from './compare';
import { plansOf, readRuns, readSuite, sealOf, versionNow, writePage, writeRun, type Level, type Result, type Run, type Suite, type WorldPlan } from './runs';

interface Judge {
  judge: (plan: WorldPlan, map: Suite['map']) => Result;
  together: (results: Result[]) => void;
  SAYS: Record<string, string>;
}
const judgeOf = (suite: string) => import(`./${suite}/judge.ts`) as Promise<Judge>;
const args = process.argv.slice(2);
const has = (name: string) => args.includes(`--${name}`);
const option = (name: string) => (has(name) ? args[args.indexOf(`--${name}`) + 1] : undefined);

/** One world in a process of its own. */
function runWorld(suite: string, plan: WorldPlan): Promise<Result> {
  return new Promise(done => {
    let got: Result | undefined;
    let said = '';
    const child = fork(fileURLToPath(import.meta.url), ['--world', suite, JSON.stringify(plan)], {
      execArgv: process.execArgv,
      stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
    });
    child.stderr?.on('data', x => (said += String(x)));
    child.on('message', x => (got = x as Result));
    child.on('exit', () => {
      const error = /^\w*Error: .*$/m.exec(said)?.[0] ?? 'no reason given';
      const nothing = { score: 0, numbers: {}, aside: {}, drama: {}, nonsense: {}, runaway: [], end: '', ms: 0 };
      done(got ?? { world: `${plan.nature} ${plan.seed}`, plan, error, ...nothing });
    });
  });
}
async function runAll(suite: string, plans: WorldPlan[]): Promise<Result[]> {
  // The long ones first, so that nobody waits for them at the end.
  const todo = [...plans].sort((a, b) => b.years - a.years);
  const results: Result[] = [];
  const hand = async () => {
    for (let plan = todo.shift(); plan; plan = todo.shift()) {
      const r = await runWorld(suite, plan);
      console.log(`${r.world}, ${plan.years} years: ${r.error ?? r.score.toFixed(1)}`);
      results.push(r);
    }
  };
  await Promise.all(Array.from({ length: Math.min(plans.length, availableParallelism()) }, hand));
  return plans.map(p => results.find(r => r.plan.seed === p.seed && r.plan.nature === p.nature)!);
}
/** How the program ends when it measured everything, and something got worse or cannot be. */
const FOUND = 3;
async function main() {
  const suite = option('suite') ?? 'v1';
  const plan = readSuite(suite);
  const level = (option('level') ?? 'normal') as Level;
  if (!(level in plan.levels)) throw new Error(`No such level: ${level}`);
  const seal = sealOf(suite);
  const { SAYS, together } = await judgeOf(suite);
  const runs = readRuns(suite);
  if (has('seal')) {
    if (runs.length) throw new Error('This suite has runs. Make a new one instead, see bench/README.md');
    const file = new URL(`./${suite}/suite.json`, import.meta.url);
    writeFileSync(file, readFileSync(file, 'utf8').replace(/"seal": "\w*"/, `"seal": "${seal}"`));
    console.log(`Sealed: ${seal}`);
    return;
  }
  if (plan.seal !== seal) {
    throw new Error(`The seal of ${plan.name} is broken: its worlds or its judges were changed. See bench/README.md`);
  }
  if (has('page')) return writePage(suite, SAYS);
  const now = versionNow();
  if (level === 'fast') {
    const found = compare({ results: await runAll(suite, plansOf(plan, level)) }, undefined, SAYS);
    console.log(found.verdict === 'broken' ? `\nBroken\n  ${found.notes.join('\n  ')}` : '\nNothing is broken');
    if (found.verdict === 'broken') process.exitCode = 1;
    return;
  }
  const mine = runs.filter(r => r.level === level);
  const last = mine.at(-1);
  if (has('accept') && last?.sim === now.sim) {
    writeRun(suite, { ...last, good: true, accepted: option('accept') });
    writePage(suite, SAYS);
    console.log(`Accepted. Later runs are held against ${last.commit}`);
    return;
  }
  if (last?.sim === now.sim && !has('again')) {
    console.log(`This simulation was measured already at ${last.at}: ${last.verdict}`);
    return;
  }
  const then = mine.findLast(r => r.good);
  const run: Run = {
    suite: plan.name,
    level,
    seal,
    at: new Date().toISOString(),
    what: option('why') ?? now.title,
    commit: now.commit,
    unsaved: now.unsaved,
    sim: now.sim,
    node: process.version,
    map: plan.map,
    against: then && `${then.at} ${then.commit}`,
    verdict: 'first',
    notes: [],
    good: false,
    accepted: option('accept'),
    results: await runAll(suite, plansOf(plan, level)),
  };
  together(run.results);
  Object.assign(run, compare(run, then, SAYS));
  run.good = !!run.accepted || !['worse', 'broken'].includes(run.verdict);
  writeRun(suite, run);
  writePage(suite, SAYS);
  const mean = run.results.reduce((s, r) => s + r.score, 0) / run.results.length;
  console.log(`\nBenchmark ${plan.name}, ${level}: ${mean.toFixed(1)}. Held against ${then?.commit ?? 'nothing'}: ${run.verdict}`);
  if (run.change) {
    const { mean: by, median, sd, ci95, worst } = run.change.score;
    console.log(
      `  Same seeds: mean ${by.toFixed(2)}, median ${median.toFixed(2)}, deviation ${sd.toFixed(2)}, 95% ${ci95.map(v => v.toFixed(2)).join(' to ')}, worst ${worst.by.toFixed(1)} in ${worst.world}`,
    );
  }
  for (const line of run.notes) console.log(`  ${line}`);
  // A finding is a result and not an accident. Whoever calls this can tell it from a world that stopped with an error.
  if (run.results.some(r => r.error)) process.exitCode = 1;
  else if (!run.good) process.exitCode = FOUND;
}
if (process.send && has('world')) {
  const [suite, plan] = args.slice(args.indexOf('--world') + 1);
  const { judge } = await judgeOf(suite);
  process.send(judge(JSON.parse(plan) as WorldPlan, readSuite(suite).map));
} else await main();
