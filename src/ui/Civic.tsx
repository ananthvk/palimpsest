// Daily life in a town on its own page, and how a realm fights and what it guards on the page of a realm.
import type { ArmyD, CivicD } from '../game/civic';
import { useAnswer } from './extra';
import { E, CLOSE } from './engine';
import { Bar, Rich } from './Inspector';
import { cap, yearIn } from './text';

export function CityLife({ id }: { id: number }) {
  const d = useAnswer<CivicD>('civic', id, 5);
  if (!d) return null;
  return (
    <>
      <section>
        <h3>Living here</h3>
        <div className="bars">
          {d.bars.map(([n, v]) => (
            <Bar key={n} n={n} v={v} c={n === 'Crime' ? '#a8324a' : undefined} />
          ))}
        </div>
        <p>
          {d.lack}. {d.grain}. {d.crime}.
        </p>
        {d.mega && (
          <p>
            <Rich s={d.mega} />.
          </p>
        )}
      </section>
      {d.built.length > 0 && (
        <section>
          <h3>What it has built, and why</h3>
          <dl className="rules">
            {d.built.map(b => (
              <div key={b.name}>
                <dt>{yearIn(b.y)}</dt>
                <dd>
                  {cap(b.name)}, because {b.why}.
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
export function Army({ id }: { id: number }) {
  const d = useAnswer<ArmyD>('army', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>How it fights</h3>
      {d.ways.length ? (
        <dl className="rules">
          {d.ways.map(x => (
            <div key={x.name}>
              <dt>{x.name}</dt>
              <dd>
                {x.what}.{' '}
                <small>
                  <Rich s={x.how} />.
                </small>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>Nobody has given it much thought. People pick something up and run at the others.</p>
      )}
      <p>{d.flag}.</p>
      {d.decree && <p>{d.decree}.</p>}
      {d.forts.length > 0 && (
        <p>
          It holds{' '}
          {d.forts.slice(0, 12).map((f, i) => (
            <span key={f.name + f.y}>
              {i > 0 && ', '}
              <button className="ref" onClick={() => E.go(f.cell, CLOSE.town)}>
                {f.name}
              </button>
            </span>
          ))}
          {d.forts.length > 12 ? ` and ${d.forts.length - 12} more forts` : ''}.
        </p>
      )}
    </section>
  );
}
