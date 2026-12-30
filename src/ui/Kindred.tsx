// On the page of a kind of people: where it came from and how it gets on with the others.
import type { KindredD } from '../game/kindred';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { cap, millions } from './text';
import './css/ways.css';

const feeling = (v: number) =>
  v > 0.3
    ? 'Fond of them'
    : v > 0.08
      ? 'Easy with them'
      : v > -0.12
        ? 'No strong view'
        : v > -0.35
          ? 'Dislikes them'
          : v > -0.6
            ? 'Hates them'
            : 'Would see them gone';

export function Kindred({ k }: { k: number }) {
  const d = useAnswer<KindredD>('kindred', k, 5);
  if (!d) return null;
  if (d.rose < 0) return <p>There are none of them yet. It could happen.</p>;
  return (
    <>
      {d.how && <p>{d.how}.</p>}
      {d.gone > 0 ? (
        <p>
          The last of them died in year {d.gone}. {d.low}.
        </p>
      ) : (
        d.low && (
          <p>
            There were {millions(d.peak.pop)} of them in year {d.peak.y}. {d.low}.
          </p>
        )
      )}
      {!d.gone && d.others.length > 0 && (
        <>
          <h4>How they feel about the others</h4>
          <dl className="feel">
            {d.others.map(o => (
              <div key={o.many}>
                <dt>{cap(o.many)}</dt>
                <dd>
                  {feeling(o.feels)}
                  {o.why && o.feels < 0 && (
                    <>
                      , since <Rich s={o.why} /> in {o.y}
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </>
  );
}
