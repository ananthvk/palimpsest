// The kinds of magic a world has: a page in the encyclopedia, and a section for peoples and the realms they rule.
import type { ArtD } from '../game/arts';
import { ACTS, METHODS, SOURCES } from '../sim/magic/parts';
import { useAnswer } from './extra';
import { E } from './engine';
import { Bar, Rich } from './Inspector';
import './css/magic.css';

const TONE = ['#b98a2f', '#3f8f8a', '#9a3f5d', '#5b62a8', '#5f8a3f', '#a85a2c', '#7a4a93', '#3a6f9a'];
const at = (all: object, k: string) => Object.keys(all).indexOf(k);
/** The sign its students draw: how it is done sets the outline, where it comes from the middle, what it does the marks. */
export function Sigil({ a }: { a: ArtD }) {
  const m = at(METHODS, a.method);
  const s = at(SOURCES, a.source);
  const x = at(ACTS, a.act);
  const n = 3 + (m % 6);
  const point = (k: number, of: number, r: number, turn = 0) => {
    const t = (k / of + turn) * Math.PI * 2 - Math.PI / 2;
    return `${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`;
  };
  const skip = n > 4 && m % 2 ? 2 : 1;
  const star = Array.from({ length: n + 1 }, (_, k) => point(k * skip, n, 36)).join('L');
  const other =
    n % 2 === 0 && skip === 2
      ? `M${Array.from({ length: n + 1 }, (_, k) => point(k * 2 + 1, n, 36)).join('L')}`
      : '';
  const q = 2 + (s % 5);
  const petals = Array.from(
    { length: q },
    (_, k) =>
      `M50 50Q${point(k - 0.35, q, 20)} ${point(k, q, 8 + (s % 3) * 7)}Q${point(k + 0.35, q, 20)} 50 50`,
  ).join('');
  const marks = Array.from({ length: n }, (_, k) => {
    const [cx, cy] = point(k, n, 36, x % 2 ? 0.5 / n : 0).split(' ');
    return x % 3 ? (
      <circle key={k} cx={cx} cy={cy} r={2 + (x % 4)} />
    ) : (
      <path key={k} d={`M${point(k, n, 31)}L${point(k, n, 46)}`} />
    );
  });
  return (
    <svg
      viewBox="0 0 100 100"
      className="sigil"
      style={{ color: TONE[s % TONE.length] }}
      role="img"
      aria-label={`The sign of ${a.name}`}
    >
      <circle cx="50" cy="50" r="45" strokeDasharray={x % 2 ? undefined : `${4 + x} ${2 + (x % 4)}`} />
      <path d={`M${star}${other}`} />
      <path d={petals} className="full" />
      <g className="full">{marks}</g>
    </svg>
  );
}
function One({ a }: { a: ArtD }) {
  return (
    <article className="art">
      <Sigil a={a} />
      <div>
        <h3>{a.name}</h3>
        <dl>
          {a.say.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}.</dd>
            </div>
          ))}
        </dl>
        <p>
          <Rich s={a.found} />.{' '}
          {a.wild > 0 && `It has got away from its masters ${a.wild === 1 ? 'once' : `${a.wild} times`}.`}
        </p>
        {a.built && (
          <p>
            <Rich s={a.built} />.
          </p>
        )}
        {a.who.length ? (
          <p>
            {a.who.slice(0, 8).map((q, i) => (
              <span key={q.id}>
                {i > 0 && ', '}
                <Rich s={`[[c${q.id}|${q.name}]]`} />{' '}
                {q.v > 0.85 ? '(masters)' : q.v > 0.5 ? '(skilled)' : '(learning)'}
              </span>
            ))}
          </p>
        ) : (
          <p>Nobody can do it any more{a.lost ? `, since ${a.lost}` : ''}.</p>
        )}
      </div>
    </article>
  );
}
export function MagicPage() {
  const all = useAnswer<ArtD[]>('arts', 0, 5);
  if (!all) return null;
  return (
    <div className="arts">
      <p>
        {all.length
          ? `There are ${all.length} kinds of magic so far. Each people finds its own, out of what its country has and what it is short of. Every kind takes something.`
          : 'Nobody has found out how to do magic here yet. It starts with somebody who can feel the lines in the ground.'}
      </p>
      {all.map(a => (
        <One key={a.id} a={a} />
      ))}
    </div>
  );
}
export function PeopleMagic({ id }: { id: number }) {
  const d = useAnswer<{ a: ArtD; v: number }[]>('artsOf', id, 5);
  if (!d?.length) return null;
  return (
    <section>
      <h3>Magic they can do</h3>
      {d.map(({ a, v }) => (
        <div key={a.id} className="art small">
          <Sigil a={a} />
          <div>
            <div className="bars">
              <Bar n={a.name} v={v} />
            </div>
            <p>
              It can {a.say[2][1]}. It takes {a.say[3][1]}.
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}
export function RealmMagic({ id }: { id: number }) {
  const p = E.f?.pols.find(q => q.id === id);
  return p ? <PeopleMagic id={p.cul} /> : null;
}
