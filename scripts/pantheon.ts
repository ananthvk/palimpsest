// Plays the Pantheon with bots. WISE=1 gives the rivals bred minds. Usage: tsx scripts/pantheon.ts <passive|random|smart|kind|smart+> <seeds>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { index } from '../src/sim/core';
import { PAN_FIRST, choosePeople, openPantheon } from '../src/sim/pantheon';
import { playYear, type Bot } from './play/bot';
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
  while (pan.phase === 'live') {
    step(w);
    w.out.length = 0;
    if (pan.offer) kinds[`${pan.offer.kind}|${pan.offer.until}`] = 1;
    for (const q of pan.prayers!) kinds[q.kind + '|' + q.id] = 1;
    casts += playYear(w, bot as Bot);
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
  );
  console.log(
    `${bot} ${s}: ${pan.phase} y${w.year} casts ${casts} | ${line.join(' ')} | ${pan.gods.map(g => `${g.name}(${g.temper}) ${(g.share * 100).toFixed(0)}% inc ${g.income.toFixed(2)} deeds ${g.deeds}${g.fell ? ' fell ' + g.fell : ''}`).join(', ')}`,
  );
}
