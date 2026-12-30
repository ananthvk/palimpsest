// Plays the Pantheon with bots. WISE=1 gives the rivals bred minds. Usage: tsx scripts/pantheon.ts <passive|random|smart|kind|smart+> <seeds>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { reply } from '../src/sim/pacts';
import { PW } from '../src/sim/powers';
import { index } from '../src/sim/core';
import { PAN_FIRST, choosePeople, miracle, openPantheon, plan, panCost } from '../src/sim/pantheon';
const [bot, seeds, hard] = process.argv.slice(2);
for (const s of seeds.split(',').map(Number)) {
  const w = createWorld({
    seed: s,
    w: 136,
    h: 86,
    shape: 'continents',
    land: 0.38,
    ...(process.env.NATURE ? { nature: process.env.NATURE as 'magic' } : {}),
  });
  while (w.year < PAN_FIRST) {
    step(w);
    w.out.length = 0;
  }
  openPantheon(w, +(hard ?? 1), process.env.WISE === '1');
  const cu = w.cultures;
  index(w);
  choosePeople(w, w.pan!.cands[bot.startsWith('smart') ? 0 : 2], '');
  const pan = w.pan!;
  void cu;
  const line: string[] = [];
  let casts = 0;
  const kinds: Record<string, number> = {};
  const errs: string[] = [];
  while (pan.phase === 'live') {
    step(w);
    w.out.length = 0;
    const g = pan.gods[0];
    if (pan.offer) {
      const o = pan.offer;
      kinds[`${o.kind}|${o.until}`] = 1;
      if (bot === 'kind' || bot === 'smart+') {
        reply(w, o.g * 2 + ((o.kind === 'threat' || o.kind === 'bribe') && g.power < 12 ? 0 : 1));
      }
    }
    for (const q of pan.prayers!) kinds[q.kind + '|' + q.id] = 1;
    if (bot === 'kind' || bot === 'smart+') {
      for (const q of [...pan.prayers!]) {
        const k = q.want.find(k => g.power >= panCost(w, 1, k, q.c, q.pol || undefined));
        if (k) {
          const e = miracle(w, 1, k, q.c, PW[k].target === 'realm' ? q.pol : undefined);
          if (e) errs.push(`${q.kind}/${k}: ${e}`);
          else casts++;
        }
      }
    }
    if (bot !== 'passive' && bot !== 'kind' && w.year % 3 === 0) {
      index(w);
      let best = plan(w, g);
      if (bot.startsWith('smart')) {
        for (let k = 0; k < 6; k++) {
          const q = plan(w, g);
          if (q && (!best || v(q) > v(best))) best = q;
        }
        function v(q: NonNullable<ReturnType<typeof plan>>) {
          return (
            (
              { convert: 9, prophet: 8, anoint: 7, hatred: 5, schism: 6, settle: 3 } as Record<string, number>
            )[q[1]] ?? 1
          );
        }
        if (best && v(best) < 5 && g.power < 25) best = null;
      }
      if (
        best &&
        g.power >= panCost(w, 1, best[1], best[2], best[3]) &&
        !miracle(w, 1, best[1], best[2], best[3], best[4])
      ) {
        casts++;
      }
    }
    if (w.year % 200 === 0) line.push(pan.gods.map(x => Math.round(x.share * 100)).join('/'));
  }
  const tally: Record<string, number> = {};
  for (const k in kinds) {
    const q = k.split('|')[0];
    tally[q] = (tally[q] ?? 0) + 1;
  }
  console.log(
    '  prayers',
    JSON.stringify(tally),
    'answered',
    pan.answered,
    'foiled',
    pan.foiled,
    [...new Set(errs)].slice(0, 3).join(' ; '),
  );
  console.log(
    `${bot} ${s}: ${pan.phase} y${w.year} casts ${casts} | ${line.join(' ')} | ${pan.gods.map(g => `${g.name}(${g.temper}) ${(g.share * 100).toFixed(0)}% inc ${g.income.toFixed(2)} deeds ${g.deeds}${g.fell ? ' fell ' + g.fell : ''}`).join(', ')}`,
  );
}
