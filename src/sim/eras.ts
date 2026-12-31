import { NAME } from './words/names';
import { ev } from './core';
import { hash, rnd } from './rng';
import type { World } from './types';
/** Historians name ages after the fact. Every 20 years, look at the shape of the world. */
export function eras(w: World) {
  let big = 0;
  for (const id of w.alive) if (!big || w.pol[id].pop > w.pol[big].pop) big = id;
  w.stats.big = big;
  w.stats.states = w.alive.length;
  if (w.year % 20 || w.year < 60) return;
  const p = w.pol[big];
  const share = p ? p.pop / (w.stats.pop + 1) : 0;
  let sick = 0;
  let war = 0;
  let land = 0;
  for (const i of w.m.landCells) {
    if (w.own[i]) land++;
    if (w.immu[i] > 0.55) sick++;
  }
  for (const x of w.active) war += w.wars[x].a.length + w.wars[x].d.length;
  const L = w.m.landCells.length;
  const f = (k: string) => w.firsts[k] && w.year - w.firsts[k] < 40;
  let kind = 'many';
  let name = '';
  const used = w.era.past ?? [];
  /** A name not used before in this world, if one is left. */ const pk = (a: string[]) => {
    const o = a.filter(x => !used.includes(x));
    const l = o.length ? o : a;
    return l[hash(w.cfg.seed, w.year) % l.length];
  };
  let second = 0;
  for (const id of w.alive) if (id !== big && (!second || w.pol[id].pop > w.pol[second].pop)) second = id;
  const q = w.pol[second];
  const rival = q ? q.pop / (w.stats.pop + 1) : 0;
  const creed = w.religions.reduce(
    (b, x) => (x && !x.died && !x.folk && (!b || x.pop > b.pop) ? x : b),
    null as World['religions'][0] | null,
  );
  const town = w.cities.reduce(
    (b, c) => (c && !c.dead && (!b || c.pop > b.pop) ? c : b),
    null as World['cities'][0] | null,
  );
  const next = w.cities.reduce((n, c) => (c && !c.dead && c !== town && c.pop > n ? c.pop : n), 0);
  if (w.late.winter && w.year - w.late.winter < 90) {
    kind = `winter${w.late.winter}`;
    name = pk(['The Long Winter', 'The Silence', 'The Ash Years', 'The Years Without Summer']);
  } else if (w.late.council && kind === 'many') {
    kind = `council${w.late.council.from}`;
    name = `The Age of the ${w.late.council.name}`;
  } else if (w.alive.length < 4) {
    kind = 'dawn';
    name = NAME.firstAge;
  } else if (sick > L * 0.34) {
    kind = 'plague';
    name = pk(['The Great Dying', 'The Empty Years', 'The Grey Century']);
  } else if (share > 0.27 && p) {
    kind = `heg${p.id}`;
    name = pk([`The ${p.adj} Hegemony`, `The ${p.adj} Peace`, `The ${p.adj} Age`]);
  } else if (f('space')) {
    kind = 'space';
    name = 'The Age of Leaving';
  } else if (f('atom')) {
    kind = 'atom';
    name = 'The Age of the Second Sun';
  } else if (f('steam')) {
    kind = 'steam';
    name = 'The Age of Smoke';
  } else if (f('ocean')) {
    kind = 'ocean';
    name = 'The Age of Sails';
  } else if (f('enlighten')) {
    kind = 'rev';
    name = 'The Age of Revolutions';
  } else if (war > w.alive.length * 0.62 && w.alive.length > 8) {
    kind = 'war';
    name = pk([
      'The Warring Realms',
      'The Age of Iron and Ash',
      'The Broken Peace',
      'The Long Wars',
      'The Time of Troubles',
      'The Burning Fields',
      'The Century of Widows',
    ]);
  } else if (land > L * 0.12) {
    kind = 'many';
    name = pk([
      'The Age of Many Crowns',
      'The Petty Kingdoms',
      'The Hundred Courts',
      'The Age of Markets',
      'The Patchwork Years',
      'The Crowded Map',
      'The Age of Small Quarrels',
      'The Quiet Centuries',
      'The Age of Envoys',
    ]);
  }
  if (kind === 'many' && p && q && share > 0.14 && rival > 0.12) {
    kind = `duel${Math.min(p.id, q.id)}`;
    name = `${p.stem} and ${q.stem}`;
  } else if (kind === 'many' && creed && creed.pop > w.stats.pop * 0.42) {
    kind = `creed${creed.id}`;
    name = `The Age of ${creed.name.replace(/^the /i, 'the ')}`;
  } else if (kind === 'many' && w.era.kind === 'many' && town && town.pop > 30 && town.pop > next * 1.5) {
    kind = `town${town.id}`;
    name = `The Century of ${town.name}`;
  }
  if (
    !name ||
    used.includes(name) ||
    kind === w.era.kind ||
    (w.year - w.era.from < 60 && kind !== 'plague' && !kind.startsWith('winter') && !kind.startsWith('heg'))
  ) {
    return;
  }
  w.era = { name, from: w.year, kind, past: [...used, name] };
  ev(w, 'era', 2, name, -1);
  void rnd;
}
