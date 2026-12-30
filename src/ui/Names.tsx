// Names: what a place calls itself, what the others call it, and the word that is used between them.
import { Rich, show } from './Inspector';
import { Written } from './Written';
import { useAnswer } from './extra';
import { E } from './engine';
import type { NameLine, NamesD } from '../game/names';
import './css/names.css';

const People = ({ ids }: { ids: number[] }) => (
  <>
    {ids.map((id, i) => (
      <span key={id}>
        {i ? (i === ids.length - 1 ? ' and ' : ', ') : ''}
        <button className="ref" onClick={() => show({ kind: 'culture', id })}>
          {E.culs.get(id)?.name ?? 'a lost people'}
        </button>
      </span>
    ))}
  </>
);
/** The name in the letters of the first people on the list who can write. */
function Hand({ n, by }: { n: string; by: number[] }) {
  const s = by.map(c => E.culs.get(c)?.scr).find(x => x && !x.lost);
  return s ? <Written s={s} text={n} size={17} wide={14} tall={2} /> : null;
}
function Line({ a }: { a: NameLine }) {
  return (
    <li>
      <div className="say">
        <b>{a.n}</b>
        <Hand n={a.n} by={a.by} />
      </div>
      <p>
        <Rich s={a.means} />. Used by the <People ids={a.by} />
        {a.to ? ` until year ${a.to}` : ''}
        {a.why && (
          <>
            {', '}
            <Rich s={a.why} />
          </>
        )}
        .
      </p>
    </li>
  );
}
function Names({ d, what }: { d: NamesD; what: 'country' | 'city' | 'people' }) {
  const g = d.agreed;
  if (!d.also.length && !d.formal && !d.means) return null;
  return (
    <section className="names">
      <h3>Names</h3>
      {d.also.length > 0 && <p className="aka">Also known as {d.also.map(a => a.n).join(', ')}.</p>}
      {d.means && what !== 'city' && (
        <p>
          {d.own}: <Rich s={d.means.replace(/^[A-Z](?=[a-z ])/, x => x.toLowerCase())} />.
          {d.formal ? ` In full, at home: ${d.formal}, ${d.title}.` : ''}
        </p>
      )}
      {g && (
        <div className="agreed">
          <p>
            <b>{g.n}</b> in letters between countries, since year {g.y}. <Rich s={g.why} />.
          </p>
          {g.past.length > 0 && (
            <p className="soft">
              Before that{' '}
              {[...g.past]
                .reverse()
                .map(a => `${a.n} (${a.y} to ${a.to})`)
                .join(', ')}
              .
            </p>
          )}
        </div>
      )}
      {d.also.length > 0 && (
        <details open={d.also.length < 4}>
          <summary>Who calls it what</summary>
          <ul>
            {[...d.also, ...d.dropped].map((a, i) => (
              <Line key={i} a={a} />
            ))}
          </ul>
        </details>
      )}
      {what === 'country' && d.former.length > 0 && (
        <details>
          <summary>
            {d.former.length === 1 ? 'One earlier name' : `${d.former.length} earlier names`} at home
          </summary>
          {d.former.map(f => (
            <div className="row" key={`${f.n}${f.from}`}>
              <span>{f.n}</span>
              <span>
                {f.from} to {f.to}
              </span>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
export function RealmNames({ id }: { id: number }) {
  const d = useAnswer<NamesD>('realmNames', id, 4);
  return d && <Names d={d} what="country" />;
}
export function CityNames({ id }: { id: number }) {
  const d = useAnswer<NamesD>('cityNames', id, 4);
  return d && d.also.length > 0 ? <Names d={d} what="city" /> : null;
}
export function PeopleNames({ id }: { id: number }) {
  const d = useAnswer<NamesD>('peopleNames', id, 10);
  return d && d.also.length > 0 ? <Names d={d} what="people" /> : null;
}
