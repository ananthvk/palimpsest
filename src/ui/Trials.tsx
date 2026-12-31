// Courts: the page of one case, where the reader may judge before the world says how it was, and lists of cases.
import { useState } from 'react';
import type { CaseD, CaseRow } from '../game/trials';
import { E, type Sel } from './engine';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/wars.css';
import './css/trials.css';

export function CasePage({ s }: { s: Sel }) {
  const d = useAnswer<CaseD>('casePage', s.id, 1);
  /** What the reader said, by case: true for guilty. */
  const [said, setSaid] = useState<Record<number, boolean>>({});
  if (!d) return <p>Nobody remembers this case any more.</p>;
  const mine = said[s.id];
  return (
    <div className="case">
      <h2>The case of {d.name}</h2>
      <p>
        <Rich s={d.who} />.
      </p>
      <p>
        <Rich s={d.charge} />.
      </p>
      <div>
        <h3>What the court heard</h3>
        <ul className="heard">
          {d.heard.map(h => (
            <li key={h.s} className={h.against ? 'against' : 'for'}>
              <span>{h.against ? 'Against' : 'For'}</span>
              <Rich s={h.s} />.
            </li>
          ))}
        </ul>
      </div>
      {mine === undefined ? (
        <div>
          <h3>And you?</h3>
          <p>You have heard what the court heard.</p>
          <p className="say">
            <button onClick={() => setSaid({ ...said, [s.id]: true })}>Guilty</button>
            <button onClick={() => setSaid({ ...said, [s.id]: false })}>Not guilty</button>
          </p>
        </div>
      ) : (
        <>
          <div>
            <h3>The court</h3>
            <p>{d.verdict ? <Rich s={`${d.verdict}.`} /> : 'The court is still sitting.'}</p>
          </div>
          <div>
            <h3>What only the world knows</h3>
            <p>
              <Rich s={d.truth.s} />.{' '}
              {mine === d.truth.did ? 'You were right.' : mine ? 'You would have punished the wrong one.' : 'You would have let the right one go.'}
            </p>
          </div>
          {d.later.length > 0 && (
            <div>
              <h3>Afterwards</h3>
              {d.later.map(q => (
                <p key={q.y + q.s}>
                  {q.y}: <Rich s={q.s} />.
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
function Rows({ rows, close, home }: { rows: CaseRow[]; close?: () => void; home?: boolean }) {
  return (
    <ul className="warlist">
      {rows.map(r => (
        <li key={r.id}>
          <button
            onClick={() => {
              close?.();
              E.select({ kind: 'case', id: r.id });
            }}
          >
            <b>{home ? r.name : `${r.name} of ${r.town}`}</b>
            <span>{r.y}</span>
          </button>
          <p>
            For {r.deed}: {r.state}.{r.wrong ? ' The court was wrong, and it came out.' : ''}
          </p>
        </li>
      ))}
    </ul>
  );
}
export function CasesPage({ close }: { close: () => void }) {
  const rows = useAnswer<CaseRow[]>('casesPage', 0, 5);
  if (!rows) return null;
  const wrong = rows.filter(r => r.wrong).length;
  return (
    <>
      <p>
        A court knows only what it is told. Open a case, read what was heard and say what you think. Then the world will tell
        you how it was.
        {wrong > 0 && ` Of the cases below, ${wrong === 1 ? 'one is' : `${wrong} are`} known to have ended wrong. There are others.`}
      </p>
      {rows.length ? <Rows rows={rows} close={close} /> : <p>Nobody has stood before a court yet that anybody talks about.</p>}
    </>
  );
}
export function TownCases({ id }: { id: number }) {
  const rows = useAnswer<CaseRow[]>('townCases', id, 5);
  if (!rows?.length) return null;
  return (
    <section>
      <h3>In the courts</h3>
      <Rows rows={rows} home />
    </section>
  );
}
export function RealmCases({ id }: { id: number }) {
  const rows = useAnswer<CaseRow[]>('realmCases', id, 5);
  if (!rows?.length) return null;
  return (
    <section>
      <h3>Names in the book of laws</h3>
      <Rows rows={rows} />
    </section>
  );
}
