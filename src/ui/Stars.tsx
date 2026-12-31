// The pages the player marked, to find them again after years, or after everybody on them is dead.
import { SAY } from '../words/screen';
import type { Star } from '../protocol';
import { E, useEngine, type Sel } from './engine';
import { show } from './Inspector';

/** What each kind of page is about, as a heading. */
const KINDS: [string, Sel['kind'][]][] = [
  ['People', ['life', 'ruler', 'master', 'line']],
  ['Realms and peoples', ['polity', 'culture', 'religion']],
  ['Places', ['city', 'cell']],
  ['Creatures and plants', ['beast', 'plant', 'spirit']],
  ['Things and stories', ['gang', 'piece', 'relic', 'game', 'art', 'drama', 'event']],
];
export function StarsPage() {
  const e = useEngine();
  const all = e.save?.stars ?? [];
  const known = new Set<string>(KINDS.flatMap(k => k[1]));
  return (
    <>
      <header>
        <h2>{SAY.favourites}</h2>
        <p>
          {all.length
            ? 'They are kept with the world, also when you leave it and come back.'
            : 'Nothing yet. Every page has a button at the top that puts it here.'}
        </p>
      </header>
      {KINDS.map(([title, kinds]) => (
        <List key={title} title={title} all={all.filter(x => kinds.includes(x.k as Sel['kind']))} />
      ))}
      <List title="Others" all={all.filter(x => !known.has(x.k))} />
    </>
  );
}
function List({ title, all }: { title: string; all: Star[] }) {
  if (!all.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      <ul className="known">
        {all.map(x => {
          const s = { kind: x.k, id: x.id } as Sel;
          return (
            <li key={`${x.k}${x.id}`}>
              <button className="link" onClick={() => show(s)}>
                {x.name}
              </button>
              , marked in year {x.y}{' '}
              <button className="turn" aria-label={`Remove ${x.name}`} onClick={() => E.star(s, x.name)}>
                Remove
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
