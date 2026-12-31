// Where benchmark runs are kept, what each one says about itself, and the page that lists them all.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inCells, type Changes } from './compare';

export interface WorldPlan {
  seed: number;
  nature: string;
  years: number;
}
/** Fast looks for what is broken. Normal and deep hold every seed against itself in an earlier run. */
export type Level = 'fast' | 'normal' | 'deep';
export interface Suite {
  name: string;
  since: string;
  map: Record<string, number | string>;
  levels: Record<Level, { nature: string; seeds: [first: number, last: number]; years: number }[]>;
  /** A fingerprint of the worlds and of the code that judges them. A suite whose seal does not fit is another suite. */ seal: string;
}
export interface Result {
  world: string;
  plan: WorldPlan;
  /** Set when the world stopped with an error. */ error?: string;
  score: number;
  /** Each measured number, and its grade from 0 to 1. */ numbers: Record<string, { v: number; g: number }>;
  /** Measured and not graded. */ aside: Record<string, number>;
  drama: Record<string, number>;
  /** What sets this world apart, as numbers. See `together` in the judge. */ portrait?: number[];
  /** What cannot be true together, with an example. */ nonsense: Record<string, { n: number; example: string }>;
  runaway: string[];
  /** A fingerprint of the world in its last year. The same one means that nothing at all changed. */ end: string;
  ms: number;
}
export type Verdict = 'first' | 'same' | 'better' | 'mixed' | 'worse' | 'broken';
export interface Run {
  suite: string;
  level: Level;
  seal: string;
  at: string;
  what: string;
  /** The version of the game: its commit, and a fingerprint of everything in src/sim. */ commit: string;
  unsaved?: boolean;
  sim: string;
  node: string;
  map: Suite['map'];
  /** The run it was held against, and what happened to every number since. */ against?: string;
  change?: Changes;
  verdict: Verdict;
  notes: string[];
  /** Later runs are held against the last good one. */ good: boolean;
  accepted?: string;
  results: Result[];
}
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const git = (...a: string[]) => execFileSync('git', a, { encoding: 'utf8', cwd: root }).trim();
const sha = (text: string) => createHash('sha1').update(text).digest('hex').slice(0, 10);

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile() && e.name.endsWith('.ts'))
    .map(e => join(e.parentPath, e.name))
    .sort();
const print = (files: string[], base: string) => sha(files.map(f => `${relative(base, f)}\n${readFileSync(f, 'utf8')}`).join('\n'));

const folder = (suite: string) => join(here, suite);
export const readSuite = (suite: string) => JSON.parse(readFileSync(join(folder(suite), 'suite.json'), 'utf8')) as Suite;
export const plansOf = (suite: Suite, level: Level): WorldPlan[] =>
  suite.levels[level].flatMap(({ nature, seeds: [first, last], years }) =>
    Array.from({ length: last - first + 1 }, (_, i) => ({ seed: first + i, nature, years })),
  );
/** What the seal of a suite should be, from its worlds and its judges as they are now. */
export function sealOf(suite: string): string {
  const { map, levels } = readSuite(suite);
  return sha(JSON.stringify({ map, levels }) + print(filesUnder(folder(suite)), folder(suite)));
}
export function versionNow() {
  return {
    commit: git('rev-parse', '--short', 'HEAD'),
    title: git('log', '-1', '--format=%s'),
    unsaved: git('status', '--porcelain', '--', 'src/sim') !== '' || undefined,
    sim: print(filesUnder(join(root, 'src/sim')), root),
  };
}
const runsIn = (suite: string) => join(folder(suite), 'runs');
export const fileOf = (r: Run) => `${r.at.slice(0, 16).replace('T', '-').replace(':', '')}-${r.commit}-${r.level}.json`;
/** All runs of a suite, oldest first. */
export function readRuns(suite: string): Run[] {
  mkdirSync(runsIn(suite), { recursive: true });
  return readdirSync(runsIn(suite))
    .filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(readFileSync(join(runsIn(suite), f), 'utf8')) as Run)
    .sort((a, b) => a.at.localeCompare(b.at));
}
export function writeRun(suite: string, run: Run) {
  const { results, ...head } = run;
  // One world a line, so that a change can be read in a diff.
  const body = `${JSON.stringify(head).slice(0, -1)},"results":[\n${results.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;
  writeFileSync(join(runsIn(suite), fileOf(run)), body);
}
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const short = (v: number) => (Math.abs(v) < 10 ? v.toFixed(2) : v.toFixed(0));

/** The latest run of a level, number by number: over all its worlds, over each kind of world, and before. */
function numbersOf(runs: Run[], level: Level, says: Record<string, string>): string {
  const mine = runs.filter(r => r.level === level);
  const last = mine.at(-1);
  if (!last) return `## Level ${level}\n\nNot run yet.\n`;
  const before = mine.findLast(r => r.good && r !== last);
  const kinds = [...new Set(last.results.map(r => `${r.plan.nature}, ${r.plan.years} years`))];
  const inKind = (r: Result, kind: string) => `${r.plan.nature}, ${r.plan.years} years` === kind;
  const cell = (rs: Result[], of: (r: Result) => number | undefined) => {
    const got = rs.map(of).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    return got.length ? short(mean(got)) : '';
  };
  const row = (name: string, of: (r: Result) => number | undefined) =>
    `| ${name} | ${cell(last.results, of)} | ${before ? cell(before.results, of) : ''} | ${kinds.map(k => cell(last.results.filter(r => inKind(r, k)), of)).join(' | ')} |`;
  return `## Level ${level}, number by number

The run of ${last.at.slice(0, 16).replace('T', ' ')} at ${last.commit}, ${before ? `held against that of ${before.at.slice(0, 16).replace('T', ' ')} at ${before.commit}` : 'the first one'}. Each world by itself stands in [the file of the run](runs/${fileOf(last)}).

| Mean of | All ${last.results.length} worlds | Before | ${kinds.join(' | ')} |
| --- | --- | --- | ${kinds.map(() => '---').join(' | ')} |
${row('**Score**', r => (r.error ? undefined : r.score))}
${Object.keys(says)
  .map(key => row(says[key], r => r.numbers[key]?.v ?? r.aside[key] ?? r.drama[key]))
  .join('\n')}
${last.change ? changedSince(last.change, says) : ''}`;
}
/** Mean, median and spread of what changed, how sure it is, and who lost most. */
function changedSince({ score, grades, drama }: Changes, says: Record<string, string>): string {
  const moved = Object.entries(grades).filter(([, c]) => Math.abs(c.mean) >= 0.01);
  return `
### What changed since then, seed by seed

Over ${score.pairs} pairs of the same seed before and after. The true mean lies in the interval with 95% confidence. One that has zero inside may be luck. Grades go from 0 to 1, and only those that moved are listed.

| | Mean change | Median | Standard deviation | 95% interval | Worst world | Worlds that gained |
| --- | --- | --- | --- | --- | --- | --- |
| **Score** | ${inCells(score)} |
${Object.entries(drama).map(([key, c]) => `| Drama: ${says[key] ?? key} | ${inCells(c)} |`).join('\n')}
${moved.map(([key, c]) => `| Grade: ${says[key] ?? key} | ${inCells(c)} |`).join('\n')}
`;
}
/** The page of a suite: every run, then every number of the latest ones. */
export function writePage(suite: string, says: Record<string, string>) {
  const plan = readSuite(suite);
  const runs = readRuns(suite);
  const rows = runs
    .toReversed()
    .map(
      r =>
        `| [${r.at.slice(0, 16).replace('T', ' ')}](runs/${fileOf(r)}) | ${r.level} | ${r.what} | ${r.commit}${r.unsaved ? '+' : ''} | \`${r.sim}\` | ${mean(r.results.map(x => x.score)).toFixed(1)} | ${Math.min(...r.results.map(x => x.score)).toFixed(0)} | ${r.change ? `${r.change.score.mean.toFixed(1)} (${r.change.score.ci95.map(v => v.toFixed(1)).join(' to ')})` : ''} | ${r.verdict}${r.accepted ? ', accepted' : ''} | ${[...(r.accepted ? [`Accepted: ${r.accepted}`] : []), ...r.notes].join('. ')} |`,
    );
  writeFileSync(
    join(folder(suite), 'README.md'),
    `# Benchmark ${plan.name}

Written by \`bench/run.ts\`. Do not edit by hand. How it works is told in [the page about benchmarks](../README.md).

Fixed since ${plan.since}, seal \`${plan.seal}\`. A plus after a commit means that the simulation had changes that were not committed yet.

| When (UTC) | Level | What had changed | Commit | Simulation | Score | Worst world | Change of the same seeds (95%) | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.join('\n')}

${numbersOf(runs, 'normal', says)}
${numbersOf(runs, 'deep', says)}`,
  );
}
