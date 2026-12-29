// Plays the Pantheon with bots. Usage: tsx scripts/pantheon.ts <passive|random|smart> <seeds>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { index } from '../src/sim/core';
import { PAN_FIRST, choosePeople, miracle, openPantheon, plan, panCost } from '../src/sim/pantheon';
const [bot, seeds, hard] = process.argv.slice(2);
for (const s of seeds.split(',').map(Number)) {
  const w = createWorld({ seed: s, w: 136, h: 86, shape: 'continents', land: 0.38 }); while (w.year < PAN_FIRST) { step(w); w.out.length = 0; } openPantheon(w, +(hard ?? 1)); const cu = w.cultures; index(w); choosePeople(w, w.pan!.cands[bot === 'smart' ? 0 : 2], ''); const pan = w.pan!; void cu; const line: string[] = []; let casts = 0;
  while (pan.phase === 'live') { step(w); w.out.length = 0; const g = pan.gods[0]; if (bot !== 'passive' && w.year % 3 === 0) { index(w); let best = plan(w, g); if (bot === 'smart') { for (let k = 0; k < 6; k++) { const q = plan(w, g); if (q && (!best || v(q) > v(best))) best = q; } function v(q: NonNullable<ReturnType<typeof plan>>) { return ({ convert: 9, prophet: 8, anoint: 7, hatred: 5, schism: 6, settle: 3 } as Record<string, number>)[q[1]] ?? 1; } if (best && v(best) < 5 && g.power < 25) best = null; } if (best && g.power >= panCost(w, 1, best[1], best[2], best[3]) && !miracle(w, 1, best[1], best[2], best[3], best[4])) casts++; }
    if (w.year % 200 === 0) line.push(pan.gods.map(x => Math.round(x.share * 100)).join('/')); }
  console.log(`${bot} ${s}: ${pan.phase} y${w.year} casts ${casts} | ${line.join(' ')} | ${pan.gods.map(g => `${g.name}(${g.temper}) ${(g.share * 100).toFixed(0)}% inc ${g.income.toFixed(2)} deeds ${g.deeds}${g.fell ? ' fell ' + g.fell : ''}`).join(', ')}`);
}
