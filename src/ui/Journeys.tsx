// People who went to see what is there: the page of one journey, all of them in the encyclopedia, the world as a people knows
// it, and who left a town.
import { useState } from 'react';
import type { JourneyD, JourneyRow, WorldKnown } from '../game/journeys';
import { Chart } from './Chart';
import { E, type Sel } from './engine';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/wars.css';
import './css/journeys.css';

const span = (r: JourneyRow) => (r.to ? `${r.y} to ${r.to}` : `since ${r.y}`);
export function JourneyPage({ s }: { s: Sel }) {
  const d = useAnswer<JourneyD>('journeyPage', s.id, 1);
  const [book, setBook] = useState(false);
  if (!d) return <p>Nobody remembers this journey any more.</p>;
  const lies = d.notes.some(n => n.lie);
  return (
    <div className="journey">
      <h2>{d.name}</h2>
      <p>
        <Rich s={d.who} />. {span(d)}, {d.state}.
      </p>
      <Chart ways={[d.way]} towns={d.towns} label={`The way ${d.name} went`} />
      <p>
        <Rich s={`${d.facts.join('. ')}.`} />
      </p>
      {d.notes.length > 0 && (
        <section>
          <h3>{book && d.book ? `“${d.book}”` : 'Notes from the road'}</h3>
          {lies && (
            <p>
              <button className="chip" aria-pressed={book} onClick={() => setBook(!book)}>
                {book ? 'Show what was really there' : d.to ? 'Show what was told at home' : 'Show what will be told at home'}
              </button>
            </p>
          )}
          <dl>
            {d.notes.map((n, k) => (
              <div key={k} className={book && n.lie ? 'tall' : ''}>
                <dt>{n.y}</dt>
                <dd>
                  <Rich s={book && n.lie ? n.lie : n.s} />.
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
function Rows({ rows, close, home }: { rows: JourneyRow[]; close?: () => void; home?: boolean }) {
  return (
    <ul className="warlist">
      {rows.map(r => (
        <li key={r.id}>
          <button
            onClick={() => {
              close?.();
              E.select({ kind: 'journey', id: r.id });
            }}
          >
            <b>{home ? r.name : `${r.name} of ${r.from}`}</b>
            <span>{span(r)}</span>
          </button>
          <p>
            To see {r.aim}: {r.state}.
          </p>
        </li>
      ))}
    </ul>
  );
}
export function JourneysPage({ close }: { close: () => void }) {
  const rows = useAnswer<JourneyRow[]>('journeysPage', 0, 5);
  if (!rows) return null;
  return (
    <>
      <p>
        Behind the lands a people knows, its map is empty. Some cannot leave it at that. They write down what they see, and not
        all of them come home with it. What a people knows of the world is drawn on its own page.
      </p>
      {rows.length ? <Rows rows={rows} close={close} /> : <p>Nobody has set out yet.</p>}
    </>
  );
}
export function PeopleKnow({ id }: { id: number }) {
  const d = useAnswer<WorldKnown>('worldKnown', id, 5);
  if (!d) return null;
  const part = Math.round(d.part * 100);
  return (
    <section>
      <h3>The world as they know it</h3>
      <Chart squares={d.squares} towns={d.towns} ways={d.ways} label="The world as this people knows it" />
      <p>
        {part > 98
          ? 'There is nothing left on it that nobody has seen.'
          : `They know ${part < 1 ? 'less than one' : part} in a hundred parts of all land. What is empty here, nobody of theirs has come home from.`}
      </p>
      {d.rows.length > 0 && <Rows rows={d.rows} />}
    </section>
  );
}
export function TownJourneys({ id }: { id: number }) {
  const rows = useAnswer<JourneyRow[]>('townJourneys', id, 5);
  if (!rows?.length) return null;
  return (
    <section>
      <h3>Who left to see the world</h3>
      <Rows rows={rows} home />
    </section>
  );
}
