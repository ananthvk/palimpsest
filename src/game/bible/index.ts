// The world bible: everything a writer needs to set a story in this world, in one plain document. Each chapter is one entry
// of CHAPTERS and reads the same pages as the panels do, so that the book and the game never disagree. The timeline is
// added by the interface, which keeps the chronicle.
import { PAGE } from '../../words/pages';
import { LAWS_ON } from '../../sim/words/groups';
import type { World } from '../../sim/types';
import { faiths, gods, magic, sky } from './beyond';
import { courts, travellers } from './lives';
import { peoples, tongues } from './peoples';
import { realms, towns } from './powers';
import { beasts, plots, stories, treasures } from './stories';

/** Lines of Markdown, or nothing when the world has nothing of the kind. */
export type Chapter = (w: World) => string[];
const CHAPTERS: [title: string, about: string, write: Chapter][] = [
  [LAWS_ON.ground, '', sky],
  ['Powers beside nature', 'What can be done here that cannot be done on Earth, and what it costs.', magic],
  ['Peoples', 'The largest first.', peoples],
  [PAGE.howTheySpeak, 'Words, and names for people and places you may want to invent. All of them are made by the sounds of the language.', tongues],
  ['Realms', 'As they stand today.', realms],
  ['Towns', 'The ten largest.', towns],
  ['Faiths', '', faiths],
  ['Gods', '', gods],
  ['Creatures', 'The ones with names.', beasts],
  ['People who went to look', 'What they noted on the road, and what they made of it at home.', travellers],
  ['Before the court', 'What was heard, what was decided, and what only the world knows.', courts],
  ['Famous things', '', treasures],
  ['Stories that happened', 'Outlines, taken from the record. Every one of these people was there.', stories],
  ['Loose threads', 'What is about to go wrong. Good places to begin.', plots],
];
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1');

/** The whole book without its timeline. */
export function bible(w: World): string {
  const out: string[] = [];
  for (const [title, about, write] of CHAPTERS) {
    const lines = write(w);
    if (!lines.length) continue;
    out.push('', `## ${title}`, '');
    if (about) out.push(`*${about}*`, '');
    out.push(...lines);
  }
  return plain(out.join('\n')).replace(/\n{3,}/g, '\n\n');
}
