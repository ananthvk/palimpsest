// Where a world gets its power, who eats whom in a province, how a town keeps its food, and what a realm lacks.
import type { EnergyD, HearthD, LarderD, WebD } from '../game/energy';
import { useAnswer } from './extra';
import { Bar, Rich } from './Inspector';
import './css/energy.css';

const COLOURS = ['#8a6a44', '#4f8fa8', '#3b3f47', '#7a4a2a', '#d9a520', '#8a5aa8', '#5fb8a0', '#9a8f4a'];
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Every source as a share of what was needed, through the years. White is what nobody had. */
function Shares({ d }: { d: EnergyD }) {
  const log = d.log;
  if (log.length < 3) return null;
  const w = 640;
  const h = 200;
  const x = (k: number) => (k / (log.length - 1)) * w;
  let below = log.map(() => 0);
  return (
    <figure className="shares">
      <svg viewBox={`0 0 ${w} ${h + 18}`} role="img" aria-label="Where power came from, through history">
        <rect width={w} height={h} fill="currentColor" opacity=".07" />
        {d.names.map((n, s) => {
          const top = log.map((l, k) => below[k] + l[s + 2] / Math.max(1, l[1]));
          const line = (a: number[]) =>
            a.map((v, k) => `${x(k).toFixed(1)} ${(h - Math.min(1, v) * h).toFixed(1)}`);
          const path = `M${line(top).join('L')}L${line(below).reverse().join('L')}Z`;
          below = top;
          return <path key={n || s} d={path} fill={COLOURS[s]} />;
        })}
        <text x="0" y={h + 14} fontSize="11" fill="currentColor">
          {log[0][0]}
        </text>
        <text x={w} y={h + 14} fontSize="11" textAnchor="end" fill="currentColor">
          {log[log.length - 1][0]}
        </text>
      </svg>
    </figure>
  );
}
export function EnergyPage() {
  const d = useAnswer<EnergyD>('energy', 0, 5);
  if (!d) return <p>The first fires have not been counted yet. Let a few years pass.</p>;
  const cold = 1 - d.now.reduce((a, b) => a + b, 0);
  return (
    <div className="energy">
      <section>
        <h3>Where the power comes from</h3>
        <p>
          Nothing is made from nothing. Everything warm, baked, forged or driven took its strength from
          somewhere, and most of those places can run out.
        </p>
        <Shares d={d} />
        <ul className="sources">
          {d.names.map((n, k) =>
            n ? (
              <li key={n}>
                <i style={{ background: COLOURS[k] }} />
                {n}
                <em>{pct(d.now[k])}</em>
              </li>
            ) : null,
          )}
          {cold > 0.01 && (
            <li>
              <i className="none" />
              Gone without
              <em>{pct(cold)}</em>
            </li>
          )}
        </ul>
      </section>
      <section>
        <h3>What is left</h3>
        <Bar n="Woods still standing" v={d.wood} />
        {d.fields.map(f => (
          <div key={f.name}>
            <Bar n={`${f.name} in open fields`} v={f.left} />
            <small>
              {f.open} {f.open === 1 ? 'field' : 'fields'} known, {f.spent} empty
            </small>
          </div>
        ))}
        <p>
          {d.heat > 0.03
            ? 'The smoke of all that burning has changed the weather. Summers are longer, and the ice is moving.'
            : d.heat > 0.008
              ? 'There is enough smoke in the air to make the world a little warmer.'
              : 'The smoke of all the fires does not yet change the weather.'}
        </p>
        {d.dark.length > 0 && (
          <p>
            Short of fire now:{' '}
            {d.dark.slice(0, 8).map((s, i) => (
              <span key={s}>
                {i > 0 && ', '}
                <Rich s={s} />
              </span>
            ))}
            .
          </p>
        )}
      </section>
    </div>
  );
}
export function LifeHere({ id }: { id: number }) {
  const d = useAnswer<WebD>('lifeHere', id, 4);
  if (!d) return null;
  return (
    <section>
      <h3>Who eats whom</h3>
      <div className="bars">
        {d.bars.map(([n, v]) => (
          <Bar key={n} n={n} v={Math.min(1, v)} />
        ))}
      </div>
      <p>
        {d.says}. {d.field && `${d.field}.`}
      </p>
    </section>
  );
}
const long = (days: number) =>
  days < 60
    ? `${Math.round(days)} days`
    : days < 700
      ? `${Math.round(days / 30)} months`
      : `${Math.round(days / 365)} years`;
export function Larder({ id }: { id: number }) {
  const d = useAnswer<LarderD>('larder', id, 5);
  if (!d) return null;
  return (
    <section>
      <h3>Keeping food</h3>
      <p>
        Half of a load is spoiled after {long(d.half)}.{' '}
        {d.ways.length
          ? `The ${d.people} have found ${d.ways.length === 1 ? 'one way' : `${d.ways.length} ways`} to slow that down.`
          : `The ${d.people} have not found a way to slow that down, so the town eats what grew nearby.`}
      </p>
      {d.ways.length > 0 && (
        <dl className="rules">
          {d.ways.map(x => (
            <div key={x.name}>
              <dt>{x.y}</dt>
              <dd>
                {x.name.charAt(0).toUpperCase() + x.name.slice(1)}. <small>{x.says}.</small>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
export function HearthPart({ id }: { id: number }) {
  const d = useAnswer<HearthD>('hearth', id, 5);
  if (!d || (!d.craves && !d.hungry.length && !d.from && d.short < 0.6)) return null;
  return (
    <section>
      <h3>Bread and fire</h3>
      {d.from && (
        <p>
          It buys {pct(d.bought)} of what it burns from <Rich s={d.from} />.
        </p>
      )}
      {d.short > 0.3 && <p>{pct(d.short)} of the fire it needs, it has to do without.</p>}
      {d.craves && (
        <p>
          <Rich s={d.craves} />.
        </p>
      )}
      {d.hungry.map((s, i) => (
        <p key={i}>
          <Rich s={s} />.
        </p>
      ))}
    </section>
  );
}
