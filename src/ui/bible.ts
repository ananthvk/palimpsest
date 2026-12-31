// Hands over the world bible as a file: the chapters from the worker, and the timeline from the chronicle kept here.
import { E } from './engine';
import { saveText } from './export';

const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1');
const LINES = 220;

export async function saveBible() {
  const f = E.f;
  if (!f) return;
  E.note('Writing the guide.', 'plain');
  const body = await E.ask<string>('bible', 0);
  if (!body) return;
  const seen = E.evs.filter(e => e.y <= f.year);
  const great = seen.filter(e => e.i >= 3);
  // A young or quiet world has few great events, so the next size down fills the page.
  const told = (great.length > 40 ? great : seen.filter(e => e.i >= 2)).slice(-LINES);
  const seed = E.save?.cfg.seed ?? 0;
  const text = [
    `# A guide to world ${seed}`,
    '',
    `Written in year ${f.year} by Elsewhen. Everything in it happened, or is so, in that world. Use it as you like.`,
    body,
    '',
    '## Timeline',
    '',
    ...told.map(e => `- **${e.y}.** ${plain(e.s)}`),
    '',
  ].join('\n');
  saveText(text, `elsewhen-guide-${seed}-year-${f.year}`);
  E.note(`The guide is saved: about ${Math.round(text.split(/\s+/).length / 1000)} thousand words.`, 'good');
}
