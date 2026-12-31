// People from elsewhere, on the page of a town, and people who live elsewhere, on the page of a people.
import { PAGE } from '../words/pages';
import type { AbroadD, QuarterD, TownFlightD } from '../game/flight';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import './css/flight.css';

const mood = (n: number) =>
  n < 0.25 ? 'Not wanted' : n < 0.45 ? 'Put up with' : n < 0.7 ? 'Neighbours' : 'Well liked';
function One({ q, town }: { q: QuarterD; town?: boolean }) {
  return (
    <li>
      <b>{q.name}</b>
      {town && (
        <>
          {' '}
          in <Rich s={q.town} />
        </>
      )}
      <span className="quiet">{q.end ? `, ${q.end}` : `, ${q.people.toLocaleString('en')} people`}</span>
      {q.says.map(s => (
        <p key={s}>
          <Rich s={s} />.
        </p>
      ))}
      {!q.end && <Bar n={mood(q.liked)} v={q.liked} c={q.liked < 0.3 ? '#a8324a' : '#2f7f79'} />}
    </li>
  );
}
export function TownFlight({ id }: { id: number }) {
  const d = useAnswer<TownFlightD>('townFlight', id, 5);
  if (!d || !(d.here.length || d.left.length)) return null;
  const now = d.here.filter(q => !q.end);
  const once = d.here.filter(q => q.end);
  return (
    <section>
      <h3>{PAGE.fromElsewhere}</h3>
      {now.length ? (
        <ul className="quarters">
          {now.map(q => (
            <One key={q.id} q={q} />
          ))}
        </ul>
      ) : (
        <p>Nobody here lives in a quarter of their own at the moment.</p>
      )}
      {once.length > 0 && (
        <details>
          <summary>Quarters that are gone</summary>
          <ul className="quarters">
            {once.map(q => (
              <One key={q.id} q={q} />
            ))}
          </ul>
        </details>
      )}
      {d.left.length > 0 && (
        <details>
          <summary>Those who left this town</summary>
          <ul className="quarters">
            {d.left.map(q => (
              <One key={q.id} q={q} town />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
export function PeopleAbroad({ id }: { id: number }) {
  const d = useAnswer<AbroadD | null>('abroad', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>{PAGE.farFromHome}</h3>
      <p>
        {d.people.toLocaleString('en')} of them live among other peoples, in{' '}
        {d.towns === 1 ? 'one town' : `${d.towns} towns`}, because they or their forebears had to run.
      </p>
      <ul className="quarters">
        {d.most.map(q => (
          <One key={q.id} q={q} town />
        ))}
      </ul>
    </section>
  );
}
