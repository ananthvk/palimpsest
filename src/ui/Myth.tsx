// A faith's own account of the world: how it was made, by whom, and what they say about things that really happened.
import { PAGE } from '../words/pages';
import './css/myth.css';
import type { CSSProperties } from 'react';
import type { Myth as Told } from '../game/myth/tell';
import { E } from './engine';
import { Rich } from './Inspector';
import { useAnswer } from './extra';

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const TIES = {
  first: 'The first',
  child: 'Child',
  sibling: 'Same age',
  mate: 'Married in',
  rival: 'The other side',
  servant: 'Does the work',
  stranger: PAGE.fromElsewhere,
  elder: 'Older, and less busy',
} as const;

export function Myth({ id }: { id: number }) {
  const d = useAnswer<Told>('myth', id, 25);
  if (!d) return null;
  return (
    <section className="mythos">
      <h3>In the beginning</h3>
      <p className="how">{d.making}</p>
      {d.story.map(p => (
        <p key={p}>{p}</p>
      ))}
      {d.like && (
        <p className="how">
          The same story is told by{' '}
          <button className="lnk" onClick={() => E.select({ kind: 'religion', id: d.like!.id })}>
            {d.like.name}
          </button>
          , where it began.
        </p>
      )}
      {d.gods.length > 1 && (
        <>
          <h3>{d.gods.length > 3 ? 'The family' : 'Who is up there'}</h3>
          <ul className="kinfolk">
            {d.gods.map(g => (
              <li key={g.name} style={{ '--c': hex(g.color) } as CSSProperties}>
                <b>{g.name}</b>
                <span>{g.does}</span>
                <small>
                  {g.under > 0 ? `Child of ${d.gods[g.under].name}` : TIES[g.tie]}
                  {g.beast && `. Comes as a ${g.beast}`.replace(/ a ([aeiou])/i, ' an $1')}
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
      {d.memories.length > 0 && (
        <>
          <h3>What they remember</h3>
          {d.memories.map(m => (
            <div className="memory" key={`${m.y}${m.told}`}>
              <p>
                <Rich s={m.told} />.
              </p>
              <p>{m.real}.</p>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
