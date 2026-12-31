// The news of the day in a town. It looks like what it was printed on, and it can be turned over to see what is true.
import { PAGE } from '../words/pages';
import { useState } from 'react';
import type { GazetteD, Item } from '../game/gazette';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/gazette.css';

const FREE = [
  [0.2, 'Only the ruler speaks'],
  [0.45, 'Much is left out'],
  [0.7, 'Most things can be said'],
  [1.1, 'Anybody may say anything, and does'],
] as const;
const CALL = { crier: 'Hear this', wall: 'Posted', sheet: 'Printed', paper: 'Morning edition', net: 'Just now' };

function Story({ it, bare, lead }: { it: Item; bare: boolean; lead: boolean }) {
  return (
    <article className={`${lead ? 'lead' : ''}${bare && it.bent ? ' turned' : ''}`}>
      <h4>{it.head}</h4>
      <p>
        <Rich s={`${bare ? it.truth : it.says}.`.replace('..', '.')} />
      </p>
      {bare && !it.bent && <small>This is how it was printed</small>}
    </article>
  );
}
export function Gazette({ id }: { id: number }) {
  const d = useAnswer<GazetteD>('gazette', id, 1);
  const [bare, setBare] = useState(false);
  if (!d) return null;
  const bent = d.items.filter(q => q.bent).length;
  return (
    <section className="gazette">
      <h3>{d.medium === 'crier' ? 'What the crier says' : PAGE.inTheNews}</h3>
      <div className={`press ${d.medium}`}>
        <header>
          <b>{d.name}</b>
          <span>{d.motto}</span>
          <span className="dated">
            {CALL[d.medium]}, year {d.y}
          </span>
        </header>
        <div className="columns">
          {d.items.map((it, n) => (
            <Story key={it.key} it={it} bare={bare} lead={n === 0} />
          ))}
        </div>
        {d.prices.length > 0 && d.medium !== 'crier' && (
          <dl>
            {d.prices.map(([what, how]) => (
              <div key={what}>
                <dt>{what}</dt>
                <dd>{how}</dd>
              </div>
            ))}
          </dl>
        )}
        {d.notices.length > 0 && (
          <ul>
            {d.notices.map(s => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )}
      </div>
      <p className="hint">
        {FREE.find(q => d.free < q[0])![1]}. <Rich s={d.why} />.
      </p>
      {bent > 0 && (
        <button aria-pressed={bare} onClick={() => setBare(!bare)}>
          {bare ? 'Back to what they print' : 'What is really the case'}
        </button>
      )}
    </section>
  );
}
