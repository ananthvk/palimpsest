// Stories of people who went to see what is there: one who did not come back and one who went after them, and one whose book
// is better than the journey was.
import { C, V } from '../../sim/core';
import type { Journey } from '../../sim/journeys';
import { manner } from '../../sim/nobles';
import type { World } from '../../sim/types';
import type { Act, Drama, Finder } from './kinds';

const way = <T>(id: number, ways: T[]): T => ways[id % ways.length];
const refer = (j: Journey) => `[[j${j.id}|${j.who.name}]]`;
const last = (j: Journey) => j.end?.y ?? j.notes.at(-1)?.y ?? j.y;
/** The notes that say most, in the order they were written. */
const pages = (j: Journey, n: number) => {
  const keen = [...j.notes].sort((a, b) => +b.s.includes('[[') - +a.s.includes('[[') || a.y - b.y).slice(0, n);
  return keen.sort((a, b) => a.y - b.y).map(q => q.s).join('. ');
};
const home = (w: World, j: Journey) => V(w.cities[j.home]);
const act = (name: string, from: number, to: number, text: string): Act => ({ name, from, to, text });

export const afterThem: Finder = w =>
  (w.journeys?.all ?? [])
    .filter(j => j.after !== undefined && j.notes.length > 2)
    .map((j): Drama | null => {
      const old = w.journeys!.all.find(q => q.id === j.after);
      if (!old?.end) return null;
      const found = old.found === j.id ? j.notes.find(n => n.s.startsWith('Found')) : undefined;
      const alive = old.end.how === 'stayed';
      const back = j.end?.how === 'home';
      const gone = j.y - old.y;
      return {
        key: `search${j.id}`,
        kind: 'Two journeys',
        title: way(j.id, [`Looking for ${old.who.name}`, 'The same road, later', `The place laid for ${old.who.name}`]),
        line: `${refer(old)} leaves ${home(w, old)} to see ${old.aim}, and does not come back. After ${gone} years ${refer(j)} goes after ${found && alive ? 'them, and finds somebody who had not wanted to be found' : found ? 'them, and finds the place' : 'them. The road is the same one, and it has not become safer'}`,
        pull: 1.1 + (found ? 0.8 : 0) + (found && alive ? 0.7 : 0) + (back ? 0.2 : 0.4),
        from: old.y,
        to: last(j),
        cast: [
          { who: old.who.name, what: `${manner(old.who)}, who went first` },
          { who: j.who.name, what: `${manner(j.who)}, who went after` },
          { who: 'Whoever stayed at home', what: 'who saw two people walk down the same street' },
        ],
        acts: [
          act('The first one', old.y, last(old), `${pages(old, 3) || 'No notes are left'}. ${old.end.s}`),
          act('The empty place', last(old), j.y, `In ${home(w, old)} they wait for ${j.y - last(old) || 1} years`),
          act('The second one', j.y, found?.y ?? last(j), pages(j, 4)),
          ...(j.end ? [act(back ? 'Home' : 'No further', j.end.y, j.end.y, j.end.s)] : []),
        ],
        asks: alive ? 'Does somebody who left have to be found?' : 'What do you bring home when you have found out?',
        eyes: [`${j.who.name}, on the road, talking to somebody who is not there`, `an innkeeper who has seen both of them`],
        tags: [`j${old.id}|`, `j${j.id}|`],
      };
    })
    .filter(d => !!d);

export const theBook: Finder = w =>
  (w.journeys?.all ?? [])
    .filter(j => j.book && j.notes.filter(n => n.lie).length > 1)
    .map((j): Drama => {
      const lies = j.notes.filter(n => n.lie);
      const worst = lies[lies.length - 1];
      return {
        key: `book${j.id}`,
        kind: 'A book that is not quite true',
        title: `“${j.book}”`,
        line: `${refer(j)} comes home to ${home(w, j)} after ${last(j) - j.y} years and writes a book. ${lies.length} things in it are better than they were`,
        pull: 0.9 + lies.length * 0.25 + j.notes.length * 0.03,
        from: j.y,
        to: last(j),
        cast: [
          { who: j.who.name, what: `${manner(j.who)}, one of the ${C(w.cultures[j.cul])}` },
          { who: 'The first reader', what: 'who has relatives there' },
          { who: 'The second reader', what: 'who would like to go' },
        ],
        acts: [
          act('What was there', j.y, last(j), pages(j, 5)),
          act('What it says in the book', last(j), last(j), lies.map(n => n.lie).join('. ')),
          act('Where that was written', worst.y, worst.y, `The page about it was begun in a place of which the notes say: ${worst.s}`),
        ],
        asks: 'Whom does it hurt?',
        eyes: [`${j.who.name}, at a lecture, being asked a precise question`, 'the mule, who was there'],
        tags: [`j${j.id}|`],
      };
    });
