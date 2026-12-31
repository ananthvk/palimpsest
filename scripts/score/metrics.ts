// What a believable world looks like in numbers. Each line has a range where all is well and a wider one outside of which
// nothing is left of the score. The ranges come from what is known about the Earth, as noted. They are wide on purpose:
// a world may differ from the Earth, but its laws should not lead somewhere no history has been.
import type { Ledger, Reading } from './ledger';
import { worstTenth, yearsCovered } from './strife';

export interface Metric {
  key: string;
  says: string;
  of: (l: Ledger) => number;
  /** nothing, good from, good to, nothing */ range: [number, number, number, number];
  why: string;
  /** How much it counts, 1 when nothing is given. */ weight?: number;
  /** Only the Earth and worlds like it are held to this. */ earthly?: true;
}
const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN);
const median = (a: number[]) => {
  const b = a.filter(v => !Number.isNaN(v)).sort((x, y) => x - y);
  return b.length ? b[b.length >> 1] : NaN;
};
const spread = (a: number[]) => Math.sqrt(mean(a.map(v => (v - mean(a)) ** 2)));
/** The first villages are there by now. */
const SETTLED = 600;
const settled = (l: Ledger) => l.readings.filter(r => r.y >= SETTLED);
/** Before the first engine. After a fall people may forget them, but the large towns do not start from nothing. */
const early = (l: Ledger) => settled(l).filter(r => r.y < (l.firsts.steam ?? Infinity));
const late = (l: Ledger) => l.readings.filter(r => r.steam > 0.6);
const enough = (rs: Reading[], n: number) => (rs.length >= n ? rs : []);
/** Growth in percent a year between readings `gap` apart. */
const growth = (rs: Reading[], gap: number) =>
  rs.slice(gap).map((r, i) => (100 * Math.log(Math.max(1, r.people) / Math.max(1, rs[i].people))) / (r.y - rs[i].y));
const between = (l: Ledger, a: string, b: string) => (l.firsts[a] && l.firsts[b] ? l.firsts[b] - l.firsts[a] : NaN);

/** The deepest fall of mankind from a height to a low within ten readings, a hundred years. The winter after the last war is left out. */
const deepest = (rs: Reading[]) =>
  Math.max(0, ...rs.flatMap((r, i) => rs.slice(i + 1, i + 11).map(q => (q.winter ? 0 : 1 - q.people / r.people))));

export const METRICS: Metric[] = [
  { key: 'grow.farm', says: 'growth of mankind before steam, % a year', of: l => { const r = enough(early(l), 30); return r.length ? (100 * Math.log(r[r.length - 1].people / r[0].people)) / (r[r.length - 1].y - r[0].y) : NaN; }, range: [-0.03, 0.01, 0.15, 0.35], why: 'About 0.04 to 0.1 over the farming ages' },
  { key: 'grow.steam', says: 'fastest fifty years of growth after steam, % a year', of: l => { const r = l.readings.filter(q => q.steam > 0.2); return r.length > 12 ? Math.max(...growth(r, 5)) : NaN; }, range: [0.05, 0.4, 2.2, 5], why: 'The Earth peaked at 2.1 in the 1960s' },
  { key: 'worst', says: 'worst fall within a century, % of mankind lost', of: l => 100 * deepest(settled(l)), range: [-1, 4, 35, 75], why: 'The fourteenth century lost perhaps a fifth' },
  { key: 'giant.usual', says: 'largest realm in a usual year, % of all land', of: l => 100 * median(settled(l).map(r => r.giant)), range: [2, 5, 25, 50], why: 'Mostly 5 to 15 on Earth, on a map with fewer countries', weight: 1.5 },
  { key: 'giant.most', says: 'largest realm ever, % of all land', of: l => 100 * Math.max(...settled(l).map(r => r.giant)), range: [5, 10, 38, 75], why: 'The largest empires held 17 to 24', weight: 1.5 },
  { key: 'realms', says: 'realms, counted as if all were equally large', of: l => median(settled(l).map(r => r.equal)), range: [2, 6, 45, 120], why: 'The Earth has about 25 today' },
  { key: 'free', says: 'people nobody rules, late in the world, %', of: l => 100 * median(l.readings.slice(-40).map(r => r.free)), range: [-1, 0, 15, 60], why: 'Hardly anybody since 1900' },
  { key: 'churn', says: 'land that changes hands, % a year', of: l => 100 * mean(settled(l).map(r => r.churn)), range: [0.01, 0.08, 1, 3], why: 'Europe since 1000: a few tenths' },
  { key: 'realm.life', says: 'mean life of a realm, years', of: l => (l.realmLives.length > 15 ? mean(l.realmLives) : NaN), range: [40, 120, 350, 900], why: 'About 220 for 41 ancient empires (Arbesman 2011)', weight: 1.5 },
  { key: 'realm.spread', says: 'spread of those lives against their mean', of: l => (l.realmLives.length > 15 ? spread(l.realmLives) / mean(l.realmLives) : NaN), range: [0.3, 0.65, 1.3, 2.2], why: 'Close to 1, as if chance decided (Arbesman 2011)' },
  { key: 'reign', says: 'mean reign, years', of: l => mean(l.reigns), range: [5, 11, 23, 38], why: 'Kings of many lands average 12 to 22' },
  { key: 'killed', says: 'monarchs who died by violence, %', of: l => (100 * l.killed) / Math.max(1, l.reigned), range: [1, 8, 30, 55], why: 'About 22 in Europe from 600 to 1800 (Eisner 2011)' },
  { key: 'house', says: 'mean time a house rules, years', of: l => mean(l.dynasties), range: [15, 45, 160, 400], why: 'Dynasties mostly last two to six reigns' },
  { key: 'war.length', says: 'mean war, years', of: l => mean(l.wars.map(x => x.years)), range: [0.5, 1.5, 8, 20], why: 'Most wars end within a few years' },
  { key: 'war.share', says: 'time a realm of some size is at war, %', of: l => (100 * l.warYears) / Math.max(1, l.realmYears), range: [3, 12, 50, 80], why: 'Great powers fought about half of the years before 1800, small ones far less', weight: 0.5 },
  { key: 'war.near', says: 'people who live where a war is fought, %', of: l => (100 * l.strife.inIt) / l.strife.people, range: [0, 1.5, 18, 40], why: 'One child in ten lived within 50 km of fighting in the 1990s and one in five in 2023 (PRIO). Our provinces are wider than that' },
  { key: 'war.few', says: 'part of the war dead that fell in the deadliest tenth of wars, %', of: l => 100 * worstTenth(l.wars.map(x => x.dead)), range: [10, 45, 97, 101], why: 'Most wars are small and a few hold most of the dead (Richardson, Clauset 2018)' },
  { key: 'war.dead', says: 'dead in wars, % of people in a century', of: l => { const r = settled(l); const years = l.readings[l.readings.length - 1].y; return (100 * l.wars.reduce((s, x) => s + x.dead, 0)) / mean(r.map(q => q.people)) / (years / 100); }, range: [0, 0.2, 4, 12], why: 'Around 1 in most centuries, 2 to 4 in the worst' },
  { key: 'rank', says: 'steepness of town sizes by rank', of: l => median(settled(l).map(r => r.rank)), range: [0.3, 0.65, 1.3, 2], why: 'About 1 (Zipf), a little less before trains' },
  { key: 'urban.farm', says: 'people in towns before steam, %', of: l => 100 * median(enough(early(l), 20).map(r => r.urban)), range: [0.5, 3, 20, 40], why: 'Between 5 and 15 for most of history' },
  { key: 'urban.steam', says: 'people in towns long after steam, %', of: l => 100 * median(enough(late(l), 15).slice(10).map(r => r.urban)), range: [8, 25, 85, 97], why: 'Half of mankind in 2007' },
  { key: 'town.farm', says: 'largest town before steam, thousands', of: l => Math.max(...enough(early(l), 20).map(r => r.topTown)), range: [15, 60, 1500, 4000], why: 'No town passed about a million before steam' },
  { key: 'town.steam', says: 'largest town ever, thousands', of: l => Math.max(...enough(late(l), 15).map(r => r.topTown)), range: [300, 1500, 45000, 120000], why: 'Greater Tokyo has 37 million' },
  { key: 'wet', says: 'towns at a river or a coast, %', of: l => 100 * median(settled(l).map(r => r.wet)), range: [30, 55, 98, 101], why: 'Nearly all old large towns' },
  { key: 'faith.top', says: 'largest faith, % of people', of: l => 100 * median(settled(l).slice(60).map(r => r.topFaith)), range: [3, 10, 50, 85], why: 'Never much above a third on Earth' },
  { key: 'faiths', says: 'faiths with more than 1% of people', of: l => median(settled(l).slice(60).map(r => r.faiths)), range: [1, 3, 25, 50], why: 'Around ten' },
  { key: 'peoples.top', says: 'largest people, % of all', of: l => 100 * median(settled(l).map(r => r.topPeople)), range: [2, 5, 35, 70], why: 'Under a fifth on Earth' },
  { key: 'gap.print', says: 'years from writing to printing', of: l => between(l, 'writing', 'printing'), range: [200, 500, 4500, 8000], why: 'Four thousand on Earth. Time runs faster here, but not like water', earthly: true },
  { key: 'gap.steam', says: 'years from printing to steam', of: l => between(l, 'printing', 'steam'), range: [20, 120, 1100, 2500], why: 'A thousand in China, three hundred in Europe', earthly: true },
  { key: 'gap.atom', says: 'years from steam to the atom', of: l => between(l, 'steam', 'atom'), range: [30, 90, 500, 1500], why: 'About 230 on Earth', earthly: true },
];
/** A war is large when it kills one in a thousand of all people alive. */
const large = (l: Ledger) => {
  const people = (y: number) => l.readings.find(r => r.y >= y)?.people ?? Infinity;
  return l.wars.filter(x => x.dead > people(x.from) / 1000);
};
const lastYear = (l: Ledger) => l.readings[l.readings.length - 1].y;
/**
 * Shown beside the grades and never counted. Somewhere on a whole planet there is nearly always a war, so there is no good
 * number for most of these. They tell a world of small quarrels from a world on fire.
 */
export const ASIDE: { key: string; says: string; of: (l: Ledger) => number }[] = [
  { key: 'war.any', says: 'years with at least one war somewhere, %', of: l => 100 * yearsCovered(l.wars, SETTLED, lastYear(l)) },
  { key: 'war.large', says: 'years with a large war, one that kills a thousandth of mankind, %', of: l => 100 * yearsCovered(large(l), SETTLED, lastYear(l)) },
  { key: 'war.larges', says: 'large wars in a century', of: l => (100 * large(l).length) / lastYear(l) },
  { key: 'war.ruled', says: 'people whose realm is at war, near or far, %', of: l => (100 * l.strife.ruledByWar) / l.strife.people },
  { key: 'war.home', says: 'time a realm of some size has a war on its own land, %', of: l => (100 * l.strife.realmsInIt) / l.strife.realms },
  { key: 'war.land', says: 'ruled land where a war is fought, %', of: l => (100 * l.strife.landInIt) / l.strife.land },
];
/** From 0 to 1, or nothing where a world never came so far. */
export function grade(m: Metric, l: Ledger): { v: number; g: number } | null {
  const v = m.of(l);
  if (!Number.isFinite(v)) return null;
  const [a, b, c, d] = m.range;
  const g = v < b ? (v - a) / (b - a) : v > c ? (d - v) / (d - c) : 1;
  return { v, g: Math.max(0, Math.min(1, g)) };
}
