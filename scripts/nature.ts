// Prints what lives and lies in a world. npx tsx scripts/nature.ts <seed> <magic|wild> [years]
import { buildMap, BIOMES } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { eraOf, ERAS, TECHS } from '../src/sim/tech';
const seed = Number(process.argv[2] ?? 1);
const nature = (process.argv[3] ?? 'wild') as 'magic' | 'wild';
const Y = Number(process.argv[4] ?? 0);
const t0 = performance.now();
const cfg = { seed, shape: 'continents' as const, w: 176, h: 110, land: 0.38, nature };
const m = buildMap(cfg);
const n = m.nat!;
const plain = (s: string) => s.replace(/\[\[\w\d+\|([^\]]+)\]\]/g, '$1');
console.log(
  `${n.world}: ${n.suns} sun(s), ${n.star.word}, ${n.moons.map(x => x.name).join(', ') || 'no moons'}, year ${n.year} days, day ${n.day} h, pull ${n.pull}, mana ${n.mana}, ${Math.round(performance.now() - t0)} ms`,
);
const a = new Array(14).fill(0);
for (const i of m.landCells) a[m.biome[i]]++;
console.log(
  BIOMES.map((b, i) => (a[i] ? `${b} ${Math.round((100 * a[i]) / m.landCells.length)}%` : ''))
    .filter(Boolean)
    .join(', '),
);
console.log('\nMATTER');
for (const q of n.matter) {
  console.log(
    ` ${q.name} (${q.kind}) hard ${q.hard.toFixed(1)} heat ${q.heat} common ${q.common.toFixed(2)}. ${q.ways.join('. ')}`,
  );
}
console.log('\nSTORY');
for (const s of n.story) console.log(` ${s.mya} mya: ${s.s}`);
const live = n.beasts.filter(x => !x.died);
console.log(`\nBEASTS ${live.length} alive of ${n.beasts.length}`);
for (const x of live) {
  console.log(
    ` ${x.name}: ${x.size.toFixed(2)} m, ${x.diet}, ${x.body.legs} legs${x.body.wings ? ', wings' : ''}${x.body.hands ? ', hands' : ''}, ${BIOMES[x.biomes[0]]}, wits ${x.wits.toFixed(2)} tame ${x.tame.toFixed(2)}${x.ride ? ' RIDE' : ''}${x.monster ? ' MONSTER' : ''}${x.folk !== undefined ? ' FOLK' : ''}. ${x.ways.join('. ')}`,
  );
}
console.log('\nPLANTS');
for (const p of n.plants) {
  console.log(
    ` ${p.name} (${p.form}, ${p.height.toFixed(1)} m) ${BIOMES[p.biomes[0]]} ${p.use}. ${p.ways.join('. ')}`,
  );
}
console.log('\nFOLK');
for (const f of n.folk) console.log(' ', JSON.stringify(f));
console.log('herd', n.herd, 'crop', n.crop, 'mount', n.mount?.name);
if (Y) {
  const w = createWorld(cfg, m);
  console.log('\nHISTORY');
  for (let y = 0; y < Y; y++) {
    step(w);
    for (const e of w.out) {
      if (
        e.k === 'nature'
          ? e.i > 1
          : e.i > 2 || (e.k === 'tech' && /magic|ward|charm|stone|gate|dead|sight/i.test(e.s))
      ) {
        console.log(`${e.y} [${e.k}] ${plain(e.s)}`);
      }
    }
    w.out.length = 0;
  }
  console.log(
    TECHS.filter(t => !t.off && !w.firsts[t.key])
      .map(t => t.name)
      .join(', '),
    '| era',
    ERAS[Math.max(...w.alive.map(p => eraOf(w.pol[p].k0, w.pol[p].k1)))],
    'pop',
    w.stats.pop | 0,
    'kinds',
    n.folk
      .map(
        (f, k) =>
          `${f.many} ${w.cultures.reduce((s, c) => s + (c && (c.kind ?? 0) === k ? c.pop : 0), 0) | 0}`,
      )
      .join(', '),
  );
}
