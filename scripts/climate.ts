// Does the climate of the Earth map agree with the Earth? Prints the class of places everybody can look up, and what the
// great currents do. For made worlds it prints how common each class is: npx tsx scripts/climate.ts [seed] [shape]
import { buildMap } from '../src/sim/terrain';
import { cellAt } from '../src/sim/terrain';
import { mapX, mapY, ready } from '../src/sim/earth';
import { climateMap, weatherAt } from '../src/game/climates';

const seed = +(process.argv[2] ?? 1);
const shape = (process.argv[3] ?? 'earth') as 'earth';
const PLACES: [string, number, number, string][] = [
  ['Lower Thames', 51.5, 0, 'Cfb'],
  ['Moscow river', 55.7, 37.6, 'Dfb'],
  ['Upper Nile', 24, 33, 'BWh'],
  ['Congo', 0, 22, 'Af'],
  ['Deccan', 18, 76, 'BSh'],
  ['Kerala', 10, 76.5, 'Am'],
  ['Amazon', -3, -60, 'Af'],
  ['Central Chile', -34, -71, 'Csb'],
  ['California', 37, -121, 'Csb'],
  ['Kansas', 39, -97, 'Dfa'],
  ['Kentucky', 37, -86, 'Cfa'],
  ['Yakutia', 62, 129, 'Dfd'],
  ['Honshu', 36, 139, 'Cfa'],
  ['North China', 38, 115, 'Dwa'],
  ['Gobi', 43, 105, 'BWk'],
  ['Sicily', 37.5, 14, 'Csa'],
  ['Serengeti', -2, 35, 'Aw'],
  ['Atacama', -23, -69, 'BWk'],
  ['Australian outback', -25, 133, 'BWh'],
  ['Tasmania', -42, 147, 'Cfb'],
  ['Labrador', 54, -62, 'Dfc'],
  ['Greenland', 72, -40, 'EF'],
];
const cfg = { seed, w: 200, h: 118, shape, land: 0.38 };
await ready(cfg);
const m = buildMap(cfg);
if (shape === 'earth') {
  for (const [name, lat, lon, want] of PLACES) {
    const i = cellAt(m, mapX(lon) * m.w, mapY(lat) * m.h);
    const t = weatherAt(m, i);
    console.log(
      `${name.padEnd(20)} ${want.padEnd(4)} got ${t.code.padEnd(4)} ${m.land[i] ? '' : 'SEA '}mean ${t.mean.toFixed(0)} ${t.cold.toFixed(0)}..${t.hot.toFixed(0)} rain ${t.rain.toFixed(0)} summer ${t.summer.toFixed(1)} wind ${t.wind}`,
    );
  }
  for (const [name, lat, lon] of [
    ['Gulf Stream', 38, -68],
    ['Canaries', 26, -18],
    ['Kuroshio', 33, 139],
    ['California current', 34, -123],
    ['Humboldt', -20, -73],
    ['Brazil current', -28, -46],
    ['Benguela', -24, 11],
    ['Agulhas', -32, 31],
  ] as [string, number, number][]) {
    const i = cellAt(m, mapX(lon) * m.w, mapY(lat) * m.h);
    const a = m.airs!;
    console.log(
      name.padEnd(20),
      `east ${a.cx[i].toFixed(2)} north ${(-a.cy[i]).toFixed(2)} warmer ${(a.gift[i] * 45).toFixed(1)}°`,
    );
  }
}
const map = climateMap(m);
const count = (id: number) => map.of.filter(x => x === id).length;
console.log(
  map.list.map(q => `${q.name} ${((100 * count(q.id)) / m.landCells.length).toFixed(0)}%`).join(', '),
);
