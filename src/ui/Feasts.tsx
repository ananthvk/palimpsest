// The days a people keeps, on its page: a year drawn as a strip with a flag for each feast, and what each is about.
import { PAGE } from '../words/pages';
import { useState } from 'react';
import type { FeastD } from '../game/feasts';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/feasts.css';

const big = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Their year from left to right, from midwinter to midwinter. */
function Year({ all, on, pick }: { all: FeastD[]; on: number; pick: (id: number) => void }) {
  return (
    <div className="feastyear" role="group" aria-label="Their feasts through the year">
      {all.map(f => (
        <button
          key={f.id}
          style={{ left: `${f.at * 100}%` }}
          aria-label={f.name}
          aria-current={on === f.id}
          title={f.name}
          onClick={() => pick(f.id)}
        />
      ))}
    </div>
  );
}
function One({ f }: { f: FeastD }) {
  const last = f.told[f.told.length - 1];
  return (
    <article className="feast">
      <h4>
        {f.name} <small>{f.gloss}</small>
      </h4>
      <p className="quiet">{f.when}.</p>
      <p>{f.does.join('. ')}.</p>
      {last ? (
        <dl className="twosides">
          <div>
            <dt>What they say</dt>
            <dd>
              <Rich s={big(last.s)} />.
            </dd>
          </div>
          <div>
            <dt>{PAGE.whatItWas}</dt>
            <dd>
              <Rich s={big(f.why)} />.
            </dd>
          </div>
        </dl>
      ) : (
        <p>
          It is kept because <Rich s={f.why} />.
        </p>
      )}
      {f.told.length > 1 && (
        <p>
          Before that they said that <Rich s={f.told[f.told.length - 2].s} />.
        </p>
      )}
      <p className="quiet">
        Since year {f.since}
        {f.from && (
          <>
            , after <Rich s={f.from} />
          </>
        )}
        .{f.kept < 0.3 && ' Only the old still bother.'}
        {f.notes.map(s => (
          <span key={s}>
            {' '}
            <Rich s={s} />.
          </span>
        ))}
      </p>
    </article>
  );
}
export function PeopleFeasts({ id }: { id: number }) {
  const all = useAnswer<FeastD[]>('feastsHere', id, 5);
  const [on, setOn] = useState(0);
  if (!all?.length) return null;
  const best = all.reduce((a, b) => (b.kept > a.kept ? b : a));
  const f = all.find(q => q.id === on) ?? best;
  return (
    <section>
      <h3>What they celebrate</h3>
      <Year all={all} on={f.id} pick={setOn} />
      <div className="feastnames">
        {all.map(q => (
          <button key={q.id} aria-pressed={q.id === f.id} onClick={() => setOn(q.id)}>
            {q.name}
          </button>
        ))}
      </div>
      <One f={f} />
    </section>
  );
}
