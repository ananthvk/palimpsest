// What a town leaves behind, on its page, and the same for the whole world in the encyclopedia.
import type { TownWasteD, WasteD } from '../game/waste';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import './css/waste.css';
import { Years } from './Years';

export function TownWaste({ id }: { id: number }) {
  const d = useAnswer<TownWasteD>('townWaste', id, 5);
  if (!d?.rows.length) return null;
  return (
    <section>
      <h3>What it leaves behind</h3>
      <ul className="leavings">
        {d.rows.map(r => (
          <li key={r.name}>
            <Bar n={r.name} v={r.lies} c={r.color} />
            <p>
              {r.way}
              {r.since && !r.way.includes('leave') ? `, since ${r.since}` : ''}. {r.says}.
            </p>
          </li>
        ))}
      </ul>
      {d.water && <p>{d.water}.</p>}
      {d.more.map(s => (
        <p key={s}>
          <Rich s={s} />.
        </p>
      ))}
    </section>
  );
}
/** One line for each kind, through the years. */
function Lines({ d }: { d: WasteD }) {
  if (d.log.length < 3) return null;
  const w = 640;
  const h = 150;
  const most = Math.max(200, ...d.log.flatMap(l => l.slice(1)));
  const x = (k: number) => (k / (d.log.length - 1)) * w;
  return (
    <>
      <svg
        className="dirtlines"
        viewBox={`0 -4 ${w} ${h + 4}`}
        role="img"
        aria-label="How dirty towns were, through history"
      >
        <rect y="-4" width={w} height={h + 4} fill="currentColor" opacity=".05" />
        {d.kinds.map((k, n) => (
          <path
            key={k.name}
            d={`M${d.log.map((l, i) => `${x(i).toFixed(1)} ${(h - (l[n + 1] / most) * h).toFixed(1)}`).join('L')}`}
            stroke={k.color}
          />
        ))}
      </svg>
      <Years from={d.log[0][0]} to={d.log[d.log.length - 1][0]} />
    </>
  );
}
/** The share that is taken away, in words when there is none. */
const moved = (share: number) => (share < 0.005 ? 'None' : `${Math.round(share * 100)}%`);

export function WastePage() {
  const d = useAnswer<WasteD>('waste', 0, 5);
  if (!d) return <p>Nobody lives close enough together yet for this to be anybody’s problem.</p>;
  return (
    <div>
      <section>
        <h3>What lies in the streets</h3>
        <p>
          Nothing that is thrown away is gone. It is in the street, or in the river, or at somebody else’s
          door. The bars show how thick it lies in an average town.
        </p>
        <Lines d={d} />
        <ul className="leavings">
          {d.kinds.map(k => (
            <li key={k.name}>
              <Bar n={k.name} v={Math.min(1, k.lies)} c={k.color} />
              <p>
                {k.says}. {moved(1 - k.stayed)} of it is moved out of the way.
              </p>
            </li>
          ))}
        </ul>
        <p>
          {d.sea < 0.05
            ? 'The sea does not notice yet.'
            : d.sea < 0.3
              ? 'The sea has begun to notice. There are fewer fish near the towns.'
              : 'The sea is a worse colour than it was. Whole coasts live on less fish.'}
        </p>
      </section>
      <section>
        <h3>What people do with it</h3>
        {d.ways
          .filter(x => x.list.length)
          .map(x => (
            <details key={x.stuff}>
              <summary>{x.stuff}</summary>
              {x.list.map(y => (
                <p key={y.name}>
                  <b>{y.name}</b>, first in {y.first}, now in{' '}
                  {y.towns === 1 ? 'one town' : `${y.towns} towns`}. {y.says}.
                  {y.gives && ` It gives ${y.gives}.`}
                </p>
              ))}
            </details>
          ))}
      </section>
      <section>
        <h3>The dirtiest towns</h3>
        {d.worst.map(t => (
          <p key={t.town}>
            <Rich s={t.town} />,{' '}
            {t.dirt > 0.8
              ? 'where one can hardly breathe'
              : t.dirt > 0.4
                ? 'where visitors do not stay long'
                : 'where it is no worse than it smells'}
          </p>
        ))}
        {d.rivers.length > 0 && (
          <p>
            The water is worst at <Rich s={d.rivers.join(', ')} />.
          </p>
        )}
      </section>
      {d.trade.length > 0 && (
        <section>
          <h3>At somebody else’s door</h3>
          {d.trade.map(t => (
            <p key={t}>
              <Rich s={t} />.
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
