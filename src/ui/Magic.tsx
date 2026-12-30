// The kinds of magic a world has: a page in the encyclopedia, and a section for peoples and the realms they rule.
import { useState } from 'react';
import type { ArtD, Belief, MagicD } from '../game/arts';
import { ACTS, METHODS } from '../sim/magic/parts';
import { SOURCES } from '../sim/magic/sources';
import { useAnswer } from './extra';
import { E, type Sel } from './engine';
import { Lines } from './Event';
import { cap } from './text';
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
const open = (id: number) => E.select({ kind: 'art', id });
const rank = (v: number) => (v > 0.85 ? 'masters' : v > 0.5 ? 'skilled' : 'learning');
function One({ a }: { a: ArtD }) {
  return (
    <article className="art">
      <button className="seal" onClick={() => open(a.id)} aria-label={`Open the page of ${a.name}`}>
        <Sigil a={a} />
      </button>
      <div>
        <h3>
          <Rich s={`[[g${a.id}|${a.name}]]`} />
        </h3>
        <p>{a.sums}.</p>
        <p>
          {a.how}. It costs {a.cost}.
        </p>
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
                <Rich s={`[[c${q.id}|${q.name}]]`} /> ({rank(q.v)})
              </span>
            ))}
          </p>
        ) : (
          <p>Nobody can do it any more{a.lost ? `, since ${a.lost}` : ''}.</p>
        )}
        <p>
          <button onClick={() => open(a.id)}>What they believe, and what is true</button>
        </p>
      </div>
    </article>
  );
}
const RIGHT = ['Wrong. In truth', 'Half right. In truth', 'Right'];
/** What a people says about it, answer by answer, each next to the truth. */
function Sides({ d, b }: { d: MagicD; b: Belief }) {
  return (
    <dl className="sides">
      {d.truth.map((t, i) => (
        <div key={t.q}>
          <dt>{t.q}</dt>
          <dd className="told">
            <b>The {b.people.name} say</b>
            {b.asked[i].say}.
          </dd>
          <dd className={`true r${b.asked[i].right}`}>
            <b>{RIGHT[b.asked[i].right]}</b>
            {b.asked[i].right === 2 ? 'That is how it is.' : `${t.is}.`}
          </dd>
        </div>
      ))}
    </dl>
  );
}
function Beliefs({ d }: { d: MagicD }) {
  const [at, setAt] = useState(0);
  const b = d.beliefs[Math.min(at, d.beliefs.length - 1)];
  return (
    <>
      <h3>What they believe, and what is true</h3>
      {d.beliefs.length > 1 && (
        <div className="rowbtn">
          {d.beliefs.map((x, i) => (
            <button key={x.people.id} aria-pressed={x === b} onClick={() => setAt(i)}>
              {x.people.name}
            </button>
          ))}
        </div>
      )}
      <Bar n="How well they do it" v={b.skill} />
      <Bar n="How much of it they understand" v={b.grasp} />
      <Sides d={d} b={b} />
      {b.rites.length > 0 && (
        <>
          <h3>Rules they keep</h3>
          <ul className="rites">
            {b.rites.map(r => (
              <li key={r.text}>
                <b>{r.text}.</b> {r.why}, in {r.y}.{' '}
                <i>{r.real ? 'This one matters.' : 'It makes no difference.'}</i>
              </li>
            ))}
          </ul>
        </>
      )}
      {b.log.length > 0 && (
        <>
          <h3>How they came to think so</h3>
          <ol className="road">
            {[...b.log].reverse().map(([y, t], i) => (
              <li key={i}>
                <b>{y}</b>
                <span>
                  <Rich s={cap(t)} />.
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      <h3>How magic works in this world</h3>
      <p>The same for every kind. Nobody is told. It has to be found out, one thing at a time.</p>
      <ul className="rites">
        {d.facts.map((f, i) => (
          <li key={i}>
            {f}.{' '}
            <i>
              {b.knows.includes(i)
                ? `The ${b.people.name} know this.`
                : `The ${b.people.name} do not know this.`}
            </i>
          </li>
        ))}
      </ul>
    </>
  );
}
export function ArtOfMagicPage({ s }: { s: Sel }) {
  const d = useAnswer<MagicD>('magicPage', s.id, 5);
  if (!d) return <p>Nobody has found this yet.</p>;
  const { a } = d;
  const told = E.evs.filter(x => x.s.includes(`[[g${s.id}|`));
  return (
    <div className="artofmagic">
      <header>
        <Sigil a={a} />
        <div>
          <h2>{a.name}</h2>
          <p>{a.sums}.</p>
        </div>
      </header>
      <p>
        What everybody sees: {d.seen[0].toLowerCase() + d.seen.slice(1)}. <Rich s={a.found} />.
      </p>
      {d.beliefs.length ? (
        <Beliefs d={d} />
      ) : (
        <>
          <h3>What it was</h3>
          <p>
            Nobody can do it any more{a.lost ? `, since ${a.lost}` : ''}. These are the answers nobody is left
            to give.
          </p>
          <dl className="sides">
            {d.truth.map(t => (
              <div key={t.q}>
                <dt>{t.q}</dt>
                <dd>{t.is}.</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <h3>Why it works at all</h3>
      <p>
        {d.holds}. {a.how}.
      </p>
      <p>
        {d.draws}.
        {a.wild > 0 && ` It has got away from its masters ${a.wild === 1 ? 'once' : `${a.wild} times`}.`}
      </p>
      {d.spent.map(q => (
        <Bar key={q.people} n={`Used up among the ${q.people}`} v={q.v} />
      ))}
      {a.built && (
        <p>
          <Rich s={a.built} />.
        </p>
      )}
      {told.length > 0 && <Lines list={told} />}
    </div>
  );
}
export function MagicPage() {
  const all = useAnswer<ArtD[]>('arts', 0, 5);
  if (!all) return null;
  return (
    <div className="arts">
      <p>
        {all.length
          ? `There are ${all.length} kinds of magic so far. Each begins with something a people noticed in its own country. All of them take their power from somewhere, and somebody pays for it. Open one to see what its people believe about it, and what is true.`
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
            <p>{a.sums}.</p>
            <button onClick={() => open(a.id)}>What they believe, and what is true</button>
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
