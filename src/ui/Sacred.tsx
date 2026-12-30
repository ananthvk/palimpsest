// The holy things of a faith on its own page, and what each side of an old war says about it on the page of a realm.
import type { BelievedD } from '../game/believed';
import type { SacredD } from '../game/sacred';
import { idol, sign } from '../render/idol';
import { useAnswer } from './extra';
import { Go, Rich } from './Inspector';
import { Plate } from './Plate';
import './css/sacred.css';

export function Sacred({ id }: { id: number }) {
  const d = useAnswer<SacredD>('sacred', id, 10);
  if (!d) return null;
  return (
    <section className="sacred">
      <h3>Its holy things</h3>
      <div className="mark">
        <Plate
          id={`sign${id}${d.sign.why}`}
          w={72}
          h={72}
          label="The sign of the faith"
          draw={g => sign(g, d.sign, d.color, 72)}
        />
        <p>{d.sign.why}.</p>
      </div>
      {d.none && (
        <p>
          <Rich s={d.none} />.
        </p>
      )}
      {d.idols.length > 0 && (
        <>
          <p>
            Nobody has seen {d.god}. {d.idols.length > 1 ? 'So every place makes its own.' : ''}
          </p>
          <ul>
            {d.idols.map((x, i) => (
              <li key={i}>
                <Plate
                  id={`idol${id}-${x.at}${x.of}`}
                  w={120}
                  h={150}
                  label={`A figure of ${d.god}`}
                  draw={g => idol(g, x, 120, 150)}
                />
                <span>
                  <b>
                    <Rich s={x.at} />
                  </b>
                  {x.why}.
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {d.book && (
        <blockquote>
          {d.book.title && (
            <b>
              {d.book.title}, or {d.book.means}
            </b>
          )}
          {d.book.lines.map((l, i) => (
            <span key={i}>
              {i + 1}. {l}.
            </span>
          ))}
          <small>
            {d.book.where && (
              <>
                The oldest copy is in <Rich s={d.book.where} />.{' '}
              </>
            )}
            {d.book.kept}.
          </small>
        </blockquote>
      )}
    </section>
  );
}
export function Believed({ id }: { id: number }) {
  const d = useAnswer<BelievedD[]>('believed', id, 10);
  if (!d?.length) return null;
  return (
    <section className="believed">
      <h3>What happened, and what is said</h3>
      {d.map(x => (
        <details key={x.war}>
          <summary>
            The {x.name}, {x.from} to {x.to}
          </summary>
          <p>{x.real}</p>
          {x.tellings.map(t => (
            <blockquote key={t.id}>
              <b>
                In{' '}
                <Go k="polity" id={t.id}>
                  {t.by}
                </Go>{' '}
                they say
              </b>
              <span>{t.s}.</span>
              <small>{t.why}.</small>
            </blockquote>
          ))}
        </details>
      ))}
    </section>
  );
}
