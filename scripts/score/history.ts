// Keeps every result, so that nobody has to remember what the score was before a change. The owner’s rule: scores and other
// measurements stay in the repo with what changed. One file a run in `scores/`, and `scores/README.md` is the table of them.
// `npx tsx scripts/score/history.ts` writes the table again.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Card } from '../score';

export interface Run {
  /** When, in UTC. */ at: string;
  /** What had changed since the run before it. */ what: string;
  commit: string;
  /** Files differed from that commit. */ unsaved?: boolean;
  /** The way of measuring. Scores with another one cannot be compared. */ ruler: string;
  years: number;
  rules: Record<string, number>;
  cards: Card[];
}
const here = dirname(fileURLToPath(import.meta.url));
const git = (...args: string[]) => execFileSync('git', args, { cwd: here, encoding: 'utf8' }).trim();
/** The folder of the main copy, also when this runs in a second worktree that will be thrown away. */
const folder = () => join(dirname(git('rev-parse', '--path-format=absolute', '--git-common-dir')), 'scores');
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);

/** A short name for all that decides about points: the ranges, what is written down, the checks, and the sum. */
export function rulerOf(read = (file: string) => readFileSync(join(here, '..', file), 'utf8')): string {
  const judge = read('score.ts').split('function judge(')[1]?.split('/** Judges many')[0] ?? '';
  const all = ['score/metrics.ts', 'score/ledger.ts', 'score/strife.ts', 'score/nonsense.ts'].map(read).join('') + judge;
  // Layout does not change a measure.
  return createHash('sha1').update(all.replace(/[\s,;()]/g, '')).digest('hex').slice(0, 6);
}
const stamp = (at: string) => at.slice(0, 16).replace('T', '-').replace(':', '');

/** Writes a run into the folder and the table. */
export function keep(cards: Card[], years: number, rules: Record<string, number>, what = '') {
  const run: Run = {
    at: new Date().toISOString(),
    what: what || git('log', '-1', '--format=%s'),
    commit: git('rev-parse', '--short', 'HEAD'),
    unsaved: git('status', '--porcelain', '--', '../../src') !== '' || undefined,
    ruler: rulerOf(),
    years,
    rules,
    cards,
  };
  writeRun(run);
  writeTable();
}
export function writeRun(run: Run) {
  mkdirSync(folder(), { recursive: true });
  // One world a line, so that a change can be read in a diff.
  const { cards, ...head } = run;
  const body = `${JSON.stringify(head).slice(0, -1)},"cards":[\n${cards.map(c => JSON.stringify(c)).join(',\n')}\n]}\n`;
  writeFileSync(join(folder(), `${stamp(run.at)}-${run.commit}.json`), body);
}
/** Everything a script prints from now on is kept too, for measurements that have no score. */
export function keepPrinted(kind: string, what: string) {
  const lines: string[] = [];
  const print = console.log;
  console.log = (...a: unknown[]) => {
    lines.push(a.join(' '));
    print(...a);
  };
  process.on('exit', code => {
    if (code || !lines.length) return;
    const at = new Date().toISOString();
    mkdirSync(folder(), { recursive: true });
    const head = `${what}\n${at.slice(0, 16)} UTC, commit ${git('rev-parse', '--short', 'HEAD')}, way of measuring ${rulerOf()}\n\n`;
    writeFileSync(join(folder(), `${stamp(at)}-${kind}.txt`), `${head}${lines.join('\n')}\n`);
    writeTable();
  });
}
const setup = (r: Run) => {
  const kinds = [...new Set(r.cards.map(c => c.name.split(' ')[0]))].join(', ');
  const seeds = [...new Set(r.cards.map(c => +c.name.split(' ')[1]))];
  const rules = Object.entries(r.rules).map(([k, v]) => `, ${k}=${v}`).join('');
  return `${kinds} ${Math.min(...seeds)} to ${Math.max(...seeds)}, ${r.years} years${rules}`;
};
export function writeTable() {
  const files = readdirSync(folder()).sort();
  const runs = files.filter(f => f.endsWith('.json')).map(f => ({ f, r: JSON.parse(readFileSync(join(folder(), f), 'utf8')) as Run }));
  runs.sort((a, b) => a.r.at.localeCompare(b.r.at));
  const value = (r: Run, key: string) => {
    const got = r.cards.flatMap(c => c.grades[key]?.v ?? []);
    return got.length ? mean(got).toFixed(Math.abs(mean(got)) < 10 ? 1 : 0) : '';
  };
  const rows = runs.map(({ f, r }) => {
    const quiet = r.cards.flatMap(c => (c.drama as Record<string, number> | undefined)?.quiet ?? []);
    return `| [${r.at.slice(0, 16).replace('T', ' ')}](${f}) | ${r.what} | ${r.commit}${r.unsaved ? '+' : ''} | \`${r.ruler}\` | ${setup(r)} | ${mean(r.cards.map(c => c.score)).toFixed(1)} | ${Math.min(...r.cards.map(c => c.score)).toFixed(0)} | ${value(r, 'realm.life')} | ${value(r, 'war.share')} | ${quiet.length ? mean(quiet).toFixed(0) : ''} |`;
  });
  const texts = files.filter(f => f.endsWith('.txt')).map(f => `- [${f}](${f}): ${readFileSync(join(folder(), f), 'utf8').split('\n')[0]}`);
  const page = `# Every score so far

Written by \`scripts/score/history.ts\`. Do not edit by hand. \`npm run score\` adds a line each time, and so do the other scripts that measure. What the numbers mean is in [handbook/scoring.md](../handbook/scoring.md).

**Compare only lines with the same way of measuring and the same worlds.** The code under "Measured by" changes when the ranges, the checks or the sum change. More worlds make a line more trustworthy. Three worlds can move by seven points through luck alone. A plus after the commit means that files had been changed since.

| When (UTC) | What had changed | Commit | Measured by | Worlds | Score | Worst world | Life of a realm, years | Time at war, % | Longest quiet, years |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.join('\n')}

## Other measurements

${texts.join('\n') || 'None yet.'}
`;
  writeFileSync(join(folder(), 'README.md'), page);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeTable();
