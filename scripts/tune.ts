// Looks for better numbers in the laws by trying: small random changes, worlds run with them, the good ones kept.
// Worlds must not get duller for it: when the story of a history suffers (see score/drama.ts) the gain is not counted.
// What wins is judged once more on worlds it has never seen, because numbers can fit four worlds and no fifth.
// Usage: npx tsx scripts/tune.ts <tries> <years> <seeds> <unseen seeds> law.number law.number … [--from law.number=value …]
//   npx tsx scripts/tune.ts 20 3000 1-3 11-13 diplomacy.swallow regions.peace belief.odds
import { keepPrinted } from './score/history';
import { ODDS, RULES, type Rule, type RuleKey } from '../src/sim/rules/list';
import { DRAMA, variety } from './score/drama';
import { judgeAll, type Card } from './score';

if (!process.send) keepPrinted('tune', `A search for better numbers: ${process.argv.slice(2).join(' ')}`);

const [tries = '12', years = '3000', known = '1-3', unseen = '11-13', ...rest] = process.argv.slice(2);
const cut = rest.indexOf('--from');
const paths = cut < 0 ? rest : rest.slice(0, cut);
const start = Object.fromEntries((cut < 0 ? [] : rest.slice(cut + 1)).map(a => [a.split('=')[0], +a.split('=')[1]]));
if (!paths.length) throw new Error('Name the numbers to try, such as diplomacy.swallow');

const jobs = (span: string): [number, string][] => {
  const [a, b = a] = span.split('-').map(Number);
  return Array.from({ length: b - a + 1 }, (_, i) => [a + i, 'earth']);
};
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
/** The least, the most and the usual value of a number in the laws. */
function limits(path: string): [number, number, number] {
  const [key, name] = path.split('.');
  const rule = RULES[key as RuleKey] as Rule | undefined;
  const num = name === 'odds' ? ODDS : rule?.nums?.[name];
  if (!num) throw new Error(`There is no ${path}`);
  return [num[0], num[1], num[2]];
}
/** Points lost for each quarter that a history has become duller than it was at first. */
function dullness(now: Card[], first: Card[]): number {
  let lost = 0;
  for (const d of DRAMA) {
    const [v, u] = [now, first].map(a => mean(a.map(c => c.drama![d.key])));
    const share = d.dull === 'low' ? v / Math.max(u, 1e-9) : u / Math.max(v, 1e-9);
    lost += Math.max(0, 0.9 - share) * 12;
  }
  const [v, u] = [now, first].map(a => variety(a.map(c => c.portrait!)));
  return lost + Math.max(0, 0.9 - v / Math.max(u, 1e-9)) * 20;
}
const worth = (cards: Card[], first: Card[]) => mean(cards.map(c => c.score)) - dullness(cards, first);
const words = (rules: Record<string, number>) => Object.entries(rules).map(([k, v]) => `${k}=${v}`).join(' ') || 'the laws as they are';
/** Somewhere near a value: mostly close, now and then far. */
function near(path: string, from: number): number {
  const [least, most] = limits(path);
  const wide = Math.random() < 0.2 ? 0.7 : 0.25;
  const by = 1 + (Math.random() * 2 - 1) * wide;
  return +Math.min(most, Math.max(least, from * by || Math.random() * most * 0.1)).toFixed(3);
}
const first = await judgeAll(jobs(known), +years, start);
let best = { rules: { ...start }, worth: worth(first, first) };
console.log(`At first ${best.worth.toFixed(1)} with ${words(start)}`);
for (let k = 1; k <= +tries; k++) {
  const rules = { ...best.rules };
  // One or two numbers at a time, so that it stays clear what helped.
  for (let n = 0; n < 1 + Math.floor(Math.random() * 2); n++) {
    const path = paths[Math.floor(Math.random() * paths.length)];
    rules[path] = near(path, rules[path] ?? limits(path)[2]);
  }
  const cards = await judgeAll(jobs(known), +years, rules);
  const good = worth(cards, first);
  console.log(`${good > best.worth ? '+' : ' '} ${k}: ${good.toFixed(1)} (dull ${dullness(cards, first).toFixed(1)}) ${words(rules)}`);
  if (good > best.worth) best = { rules, worth: good };
}
const [before, after] = [await judgeAll(jobs(unseen), +years, start), await judgeAll(jobs(unseen), +years, best.rules)];
console.log(`\nBest: ${words(best.rules)}`);
console.log(`On worlds it has not seen: ${worth(before, before).toFixed(1)} before, ${worth(after, before).toFixed(1)} with it`);
