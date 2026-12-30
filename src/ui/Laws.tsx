import './css/rule.css';
import { useState } from 'react';
import type { BookD, HereD, LawLine, VersusD } from '../game/lawbook';
import { useAnswer } from './extra';
import { Rich } from './Inspector';

const upper = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function Line({ l }: { l: LawLine }) {
  return (
    <li>
      <p>
        <b>{l.name}.</b> {l.say}.{l.punish && <span className="pain"> Punished with {l.punish}.</span>}
      </p>
      <small>
        {l.by === 'custom' ? 'Custom' : `By ${l.by}`}, year {l.y}: <Rich s={l.why} />.
      </small>
      {l.other.map(([place, say]) => (
        <small className="other" key={place}>
          Not in <Rich s={place} />: {say[0].toLowerCase() + say.slice(1)}.
        </small>
      ))}
    </li>
  );
}
/** The laws of a realm by kind, where they come from, and where they stop. */
export function Laws({ id }: { id: number }) {
  const d = useAnswer<BookD>('laws', id, 5);
  if (!d) return null;
  return (
    <section className="lawbook">
      <h3>Laws of the realm</h3>
      <p>
        {d.count} laws.
        {d.great &&
          ` Most were written down as ${d.great.name} in year ${d.great.y}, by order of ${d.great.by}.`}
        {d.does.length > 0 && ` Together they mean ${d.does.join(', ')}.`}
      </p>
      {d.parts.length > 0 && (
        <>
          <h4>Where another law runs</h4>
          {d.parts.map((q, i) => (
            <div className="row" key={i}>
              <span>
                Around <Rich s={q.place} />
                {q.kept ? `, still the law of ${q.kept}` : ', a law of its own'}
              </span>
              <span>
                {q.differ} {q.differ === 1 ? 'difference' : 'differences'}
              </span>
            </div>
          ))}
        </>
      )}
      {d.groups.map(g => (
        <details key={g.name}>
          <summary>
            {g.name} <small>{g.laws.length}</small>
          </summary>
          <ul>
            {g.laws.map(l => (
              <Line key={l.name} l={l} />
            ))}
          </ul>
        </details>
      ))}
      {d.odd.length > 0 && (
        <details open>
          <summary>
            Found nowhere else <small>{d.odd.length}</small>
          </summary>
          <ul>
            {d.odd.map(o => (
              <li key={o.say}>
                <p>
                  <Rich s={o.say} />.<span className="pain"> Punished with {o.punish}.</span>
                </p>
                <small>
                  {o.by === 'custom' ? 'Custom' : `By ${o.by}`}, year {o.y}: <Rich s={o.why} />.
                </small>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Versus key={id} id={id} near={d.near} />
    </section>
  );
}
function Versus({ id, near }: { id: number; near: BookD['near'] }) {
  const [b, setB] = useState(0);
  if (!near.length) return null;
  return (
    <details>
      <summary>Compare with a neighbour</summary>
      <select aria-label="Compare with" value={b} onChange={e => setB(+e.target.value)}>
        <option value={0}>Choose a realm</option>
        {near.map(q => (
          <option key={q.id} value={q.id}>
            {q.name}
          </option>
        ))}
      </select>
      {b > 0 && <Side pair={id * 65536 + b} />}
    </details>
  );
}
function Side({ pair }: { pair: number }) {
  const d = useAnswer<VersusD>('lawsVersus', pair, 5);
  if (!d) return <p className="soft">Reading both books</p>;
  return (
    <>
      <p className="soft">
        They agree on {d.same} subjects and differ on {d.rows.length}.
      </p>
      <table className="versus">
        <thead>
          <tr>
            <th>{d.a}</th>
            <th>{d.b}</th>
          </tr>
        </thead>
        {d.rows.map(r => (
          <tbody key={r.name}>
            <tr>
              <th colSpan={2}>{r.name}</th>
            </tr>
            <tr>
              <td className={r.crime === 'a' ? 'crime' : ''}>{r.a || 'No law'}</td>
              <td className={r.crime === 'b' ? 'crime' : ''}>{r.b || 'No law'}</td>
            </tr>
          </tbody>
        ))}
      </table>
    </>
  );
}
/** On the land page: what is a crime on this side of the line and not on the other. */
export function LawHere({ id }: { id: number }) {
  const d = useAnswer<HereD>('lawHere', id, 5);
  if (!d) return null;
  return (
    <section className="lawhere">
      <h3>The law here</h3>
      <p>
        People here live by the law of {d.kept ? `${d.kept}, which no longer rules them` : <Rich s={d.own} />}
        .
      </p>
      {d.over.map((o, i) => (
        <div key={i}>
          {o.here.length > 0 && (
            <p>
              A crime here, and not in <Rich s={o.place} />: {o.here.slice(0, 5).join(', ')}.
            </p>
          )}
          {o.there.length > 0 && (
            <p>
              No crime here, and one in <Rich s={o.place} />: {o.there.slice(0, 5).join(', ')}.
            </p>
          )}
        </div>
      ))}
      {d.odd.length > 0 && (
        <p>
          <Rich s={upper(d.odd[d.odd.length - 1])} />.
        </p>
      )}
    </section>
  );
}
