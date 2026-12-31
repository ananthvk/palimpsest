// The whole story of a town, living or dead, as chapters. Every line is read from the records of the town (sim/annals.ts),
// its scars, its wonders and what is known to lie there now. A chapter is the time under one realm.
import { FAILED } from '../sim/annals';
import { F, P, V, upper } from '../sim/core';
import { I } from '../sim/relics';
import { ERAS } from '../sim/tech';
import type { City, Polity, World } from '../sim/types';
import { HAUNTS } from '../sim/souls/haunts';
import { BUILDINGS, type BuildingKey } from '../sim/town/buildings';
import { whyBuilt } from '../sim/town/whys';

export interface Chapter {
  title: string;
  /** The realm whose time this was, or 0. */ realm: number;
  from: number;
  to: number;
  lines: [year: number, text: string][];
}
export interface TownStory {
  /** One paragraph: what it was, in numbers that were written down. */ sum: string;
  chapters: Chapter[];
  /** Why it ended, for a ruin. */ end: string[];
  /** What happened there since, and what is still there. */ since: string[];
}
type Line = [year: number, text: string];

const pairs = (list: number[] = []) =>
  Array.from({ length: list.length / 2 }, (_, k) => [list[k * 2], list[k * 2 + 1]] as const);
const people = (n: number) =>
  n >= 1000
    ? `${(n / 1000).toFixed(1).replace('.0', '')} million people`
    : `${Math.max(100, Math.round(n * 10) * 100).toLocaleString('en')} people`;
const years = (n: number) => (n === 1 ? 'one year' : `${n} years`);
const join = (list: string[]) => list.join(', ').replace(/, ([^,]*)$/, ' and $1');

/** Everything with a year on it, except who ruled. */
function lines(w: World, c: City): Line[] {
  const out: Line[] = [];
  const add = (y: number, s: string) => out.push([y, upper(s)]);
  const a = c.annals;
  const old = c.over ? w.cities[c.over] : null;
  add(
    c.founded,
    old
      ? `It is founded on the ruins of ${V(old)}, which had been empty for ${years(c.founded - old.dead)}`
      : 'It is founded',
  );
  c.past.forEach((p, k) => add(p.y, `${p.name} is renamed ${c.past[k + 1]?.name ?? c.name}`));
  for (const [y, share, how] of c.scars ?? []) {
    const much =
      share > 0.7
        ? 'Almost all of it'
        : share > 0.4
          ? 'Half of it'
          : share > 0.2
            ? 'A good part of it'
            : 'A few streets of it';
    add(y, `${much} ${share > 0.2 ? 'is' : 'are'} wrecked, ${how}`);
  }
  // A border town changes its prayers with every garrison. Only what lasted is told.
  const faiths = pairs(a?.rel).filter(([y], k, all) => (all[k + 1]?.[0] ?? w.year + 99) - y >= 20);
  let before = 0;
  for (const [y, r] of faiths) {
    if (!w.religions[r] || r === before) continue;
    const f = F(w.religions[r]);
    add(y, before ? `It turns from ${F(w.religions[before])} to ${f}` : `It follows ${f}`);
    before = r;
  }
  for (const [from, to] of pairs(a?.seat)) {
    const last = to >= (c.dead || w.year) - 1;
    add(
      from,
      to > from
        ? `It becomes a capital, ${last && !c.dead ? 'and still is' : `for ${years(to - from + 1)}`}`
        : 'It is a capital, for a year',
    );
  }
  const sick = pairs(a?.sick);
  for (const [from, to] of sick.slice(-10)) {
    add(
      from,
      to > from
        ? `A plague is in the streets for ${years(to - from + 1)}`
        : 'A plague comes and goes within the year',
    );
  }
  for (const q of c.wonders) {
    add(q.y, `${q.name} is raised`);
    if (q.gone) add(q.gone, `${q.name} is ${q.fate}`);
  }
  for (const [k, y] of Object.entries(c.civic?.built ?? {})) {
    if (BUILDINGS[k]) add(y, `It builds ${BUILDINGS[k].name}, because ${whyBuilt(c, k as BuildingKey)}`);
  }
  for (const q of c.known) add(q.y, `${q.name}, ${q.what}, is remembered here`);
  let age = -1;
  for (const [y, , era] of c.rings ?? []) {
    if (era > age && age >= 0)
      {add(y, `It has grown again, and its new streets belong to the ${ERAS[era].toLowerCase()} age`);}
    age = Math.max(age, era);
  }
  for (const x of w.relics?.all ?? []) if (x.city === c.id) add(x.y, `${x.maker} makes ${I(x)} here`);
  return out.sort((x, y) => x[0] - y[0]);
}
/** Who sat on the throne while the town belonged to a realm. */
function rulers(p: Polity, from: number, to: number): string {
  const all = p.reigns.filter(r => r.from <= to && (r.to || to) >= from).length;
  if (!all) return '';
  const best = p.reigns
    .filter(r => r.from <= to && (r.to || to) >= from && r.ep)
    .slice(0, 3)
    .map(r => `${r.name} ${r.ep}`);
  if (all === 1) return best.length ? `${best[0]} rules it all that time` : '';
  return `${all} rulers in that time${best.length ? `, ${best.length < all ? 'among them ' : ''}${join(best)}` : ''}`;
}
function chapters(w: World, c: City): Chapter[] {
  const end = c.dead || w.year;
  const all = lines(w, c);
  const own = pairs(c.annals?.own);
  if (!own.length || own[0][0] > c.founded) own.unshift([c.founded, own.length ? 0 : c.by]);
  // A town that is fought over changes hands every other year. Such years are one chapter.
  const spans: { p: number; from: number; to: number; turns: number }[] = [];
  own.forEach(([from, p], k) => {
    const to = k + 1 < own.length ? own[k + 1][0] : end;
    const last = spans[spans.length - 1];
    if (last && (last.p === p || to - from < 12 || last.to - last.from < 4)) {
      if (last.p !== p && last.to - last.from < 4 && to - from >= 12) last.p = p;
      else if (last.p !== p) last.turns++;
      last.to = to;
    } else spans.push({ p, from, to, turns: 0 });
  });
  return spans.map((s, k) => {
    const p = s.p ? w.pol[s.p] : null;
    const list = all.filter(l => (l[0] >= s.from || !k) && (l[0] < s.to || k === spans.length - 1));
    if (p) {
      const who = rulers(p, s.from, s.to);
      if (who) list.splice(k ? 0 : 1, 0, [s.from, who]);
    }
    if (s.turns)
      {list.push([
        s.to,
        `It changed hands ${s.turns === 1 ? 'once more' : `${s.turns} more times`} in these years`,
      ]);}
    return { title: p ? `Under ${P(p)}` : 'On its own', realm: s.p, from: s.from, to: s.to, lines: list };
  });
}
/** What the records of its last year say was wrong. */
function ending(w: World, c: City): string[] {
  const out: string[] = [];
  const z = c.last;
  if (!c.dead) return out;
  if (z) {
    if (z.why.length) out.push(`When it emptied, ${join(z.why.map(k => FAILED[k]))}`);
    out.push(
      z.pop < c.peak * 0.1
        ? `${people(z.pop)} were left of ${people(c.peak)}. It had been emptying for a long time`
        : `${people(z.pop)} lived in it in its last year`,
    );
  }
  const hits = (c.scars ?? []).filter(s => c.dead - s[0] < 60);
  if (hits.length)
    {out.push(`In its last sixty years it was wrecked ${hits.length === 1 ? 'once' : `${hits.length} times`}`);}
  return out;
}
/** What the people above still know about a town in the sea. */
function below(w: World, c: City): string[] {
  const s = c.sunk!;
  const out: string[] = [];
  const kin = (w.flight?.all ?? []).filter(q => !q.end && q.from === c.id).map(q => V(w.cities[q.to]));
  if (kin.length) out.push(`People from here still live together in ${join(kin)}`);
  if (s.heard) out.push(`Something was last heard or brought up from it in ${s.heard}`);
  if (s.doubt && !s.seen) out.push(`Since ${s.doubt} scholars have said that it never existed`);
  if (s.seen) out.push(`Divers from ${V(w.cities[s.by!])} went down to look in ${s.seen}`);
  return out;
}
function since(w: World, c: City): string[] {
  const out: string[] = [];
  if (!c.dead) return out;
  const above = w.cities.find(x => x?.over === c.id);
  out.push(
    above
      ? `${V(above)} was built on top of it in ${above.founded}`
      : c.sunk
        ? `It has been under the sea for ${years(w.year - c.dead)}. ${Math.max(1, Math.round(c.sunk.dead * 10) / 10)} thousand people went with it`
        : `Nothing has been built on it for ${years(w.year - c.dead)}`,
  );
  if (c.sunk) out.push(...below(w, c));
  if (c.dug) out.push(`People last dug here in ${c.dug}`);
  for (const h of w.souls?.haunts ?? []) {
    if (h.cell !== c.cell) continue;
    out.push(
      h.gone
        ? `It was haunted from ${h.y} to ${h.gone}`
        : `It is haunted since ${h.y}${h.name ? ` by ${h.name}` : ''}. ${HAUNTS[h.kind].now}`,
    );
  }
  const lost = (w.relics?.all ?? []).filter(x => !x.gone && x.keep.in === 'lost' && x.keep.id === c.cell);
  if (lost.length) out.push(`${join(lost.map(I))} lies somewhere under it, and nobody knows`);
  return out;
}
/** The question of the pages of towns and ruins. */
export function townStory(w: World, id: number): TownStory | null {
  const c = w.cities[id];
  if (!c) return null;
  const end = c.dead || w.year;
  const wars = new Set((c.annals?.war ?? []).filter((_, k) => k % 3 === 2)).size;
  const owners = new Set(
    pairs(c.annals?.own)
      .map(x => x[1])
      .filter(Boolean),
  ).size;
  const rings = c.rings ?? [];
  const best = rings.length ? rings[rings.length - 1][0] : 0;
  const known = (c.annals?.tech.length ?? 0) / 2;
  const sum = [
    `${c.dead ? 'It lasted' : 'It is'} ${years(end - c.founded)}${c.dead ? '' : ' old'} and held ${people(c.peak)} at its largest${best > c.founded + 20 ? `, some time after year ${best}` : ''}`,
    `${owners ? `It has belonged to ${owners === 1 ? 'one realm' : `${owners} realms`}` : 'No realm ever held it'}${wars ? ` and been through ${wars === 1 ? 'one war' : `${wars >= 60 ? 'at least ' : ''}${wars} wars`}` : ''}`,
    known ? `${known} arts and tools reached it while it stood` : '',
  ];
  return {
    sum: `${sum.filter(Boolean).join('. ')}.`,
    chapters: chapters(w, c),
    end: ending(w, c),
    since: since(w, c),
  };
}
