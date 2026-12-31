// How a people speaks, on its page: its sentences, what is said and when, and a dictionary that can be searched.
import { PAGE } from '../words/pages';
import { useState } from 'react';
import type { TongueD } from '../game/tongue';
import { useAnswer } from './extra';
import './css/speak.css';

function Dictionary({ all }: { all: TongueD['all'] }) {
  const [find, setFind] = useState('');
  const q = find.trim().toLowerCase();
  const hits = all.filter(([a, b]) => !q || a.includes(q) || b.toLowerCase().includes(q));
  return (
    <details className="dictionary">
      <summary>Dictionary, {all.length} words</summary>
      <input
        type="search"
        value={find}
        placeholder="A word in either tongue"
        aria-label="Search the dictionary"
        onChange={e => setFind(e.target.value)}
      />
      <dl>
        {hits.map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
      {!hits.length && <p>They have no word for that, or do not admit to it.</p>}
    </details>
  );
}
export function PeopleSpeak({ id }: { id: number }) {
  const d = useAnswer<TongueD>('tongue', id, 25);
  if (!d) return null;
  return (
    <section>
      <h3>{PAGE.howTheySpeak}</h3>
      <p>
        {d.order} {d.describe}
        {d.article && (
          <>
            {' '}
            Names of countries take the small word <i>{d.article}</i>.
          </>
        )}
      </p>
      <dl className="speech">
        {d.says.map(s => (
          <div key={s.when}>
            <dt>{s.when}</dt>
            <dd>
              <span className="glossed">
                {s.words.map(([word, idea], i) => (
                  <ruby key={i}>
                    {word}
                    <rt>{idea}</rt>
                  </ruby>
                ))}
              </span>
              <span>{s.means}.</span>
            </dd>
          </div>
        ))}
      </dl>
      {d.loans && (
        <p>
          Theirs is a mixed tongue. From {d.loans.from} came the words for{' '}
          {d.loans.words
            .slice(0, 8)
            .map(([a, b]) => `${a} (${b})`)
            .join(', ')}
          {d.loans.words.length > 8 && ` and ${d.loans.words.length - 8} more we know of`}.
        </p>
      )}
      <Dictionary all={d.all} />
    </section>
  );
}
