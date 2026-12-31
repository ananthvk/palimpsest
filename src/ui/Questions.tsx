// The great questions: what peoples believe about the world, who said otherwise, and what the player alone can see.
import { PAGE } from '../words/pages';
import { useState } from 'react';
import type { QuestionD, ThoughtD } from '../game/thought';
import { useAnswer } from './extra';
import { Cosmos } from './Cosmos';
import { Rich } from './Inspector';
import { E } from './engine';
import './css/questions.css';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const stand = (v: number) =>
  v < 0.02
    ? 'has not asked'
    : v < 0.1
      ? 'has heard talk'
      : v < 0.5
        ? 'argues'
        : v < 0.85
          ? 'mostly convinced'
          : 'convinced';

/** The way of the first great voyage, drawn over a plain outline of the lands. */
function Way({ way }: { way: number[] }) {
  const m = E.m!;
  let land = '';
  for (const i of m.landCells) land += `M${i % m.w} ${Math.floor(i / m.w)}h1v1h-1z`;
  let path = '';
  way.forEach((i, k) => {
    const x = (i % m.w) + 0.5;
    const before = k ? (way[k - 1] % m.w) + 0.5 : x;
    path += `${!k || Math.abs(x - before) > m.w / 2 ? 'M' : 'L'}${x} ${Math.floor(i / m.w) + 0.5}`;
  });
  return (
    <svg className="greatway" viewBox={`0 0 ${m.w} ${m.h}`} role="img" aria-label="The way they took">
      <path d={land} fill="#c9bfa6" />
      <path d={path} fill="none" stroke="#a8324a" strokeWidth={1} strokeDasharray="2.4 1.6" />
    </svg>
  );
}
function Shape({ d }: { d: ThoughtD }) {
  const q = d.questions[0];
  return (
    <>
      <div className="truth">
        <Cosmos of={d.truth?.key ?? 'ball'} label="The world as it is" />
        <div>
          <b>What only you can see</b>
          <p>
            {d.truth
              ? `The world is flat, and it is ${d.truth.say}.`
              : 'The world is a ball. Sail far enough and you come home.'}{' '}
            {d.truth &&
              (d.under ? `People have known since ${d.under}.` : 'Nobody has looked underneath yet.')}
          </p>
          {d.sailed && (
            <p>
              {d.sailed.who} settled it by ship, from {d.sailed.y} to {d.sailed.back}.
            </p>
          )}
          {d.away && (
            <p>
              {d.away.who} set out in {d.away.y} to see, and is still away.
            </p>
          )}
          {d.lost > 0 && (
            <p>
              {d.lost} {d.lost > 1 ? 'expeditions' : 'expedition'} never came back.
            </p>
          )}
        </div>
      </div>
      {d.sailed && <Way way={d.sailed.way} />}
      <ul className="pictures">
        {q.peoples.slice(0, 9).map(p => (
          <li key={p.id}>
            <Cosmos of={p.v >= 0.5 && d.round ? 'ball' : p.picture} label={p.old} />
            <Rich s={p.name} />
            <small>
              {p.v >= 0.5
                ? d.round
                  ? 'It is a ball. They used to say: '
                  : 'It has an edge. They still say: '
                : ''}
              {p.old}.
            </small>
          </li>
        ))}
      </ul>
    </>
  );
}
function Sides({ q }: { q: QuestionD }) {
  return (
    <>
      <div className="answers">
        <p>
          <b>Of old</b> {q.peoples[0]?.old}.
        </p>
        <p>
          <b>Now</b> {q.now}.{' '}
          {q.share ? `${pct(q.share)} of all people live among those who think so.` : 'Nobody thinks so yet.'}
        </p>
      </div>
      <ul className="stands">
        {q.peoples.map(p => (
          <li key={p.id}>
            <Rich s={p.name} />
            <i>
              <s style={{ width: pct(p.v) }} />
            </i>
            <small>{stand(p.v)}</small>
          </li>
        ))}
      </ul>
    </>
  );
}
export function Questions() {
  const d = useAnswer<ThoughtD>('thought', 0, 5);
  const [at, setAt] = useState(0);
  if (!d) return null;
  const q = d.questions[at] ?? d.questions[0];
  return (
    <div className="questions">
      <nav aria-label={PAGE.greatQuestions}>
        {d.questions.map((x, i) => (
          <button
            key={x.key}
            className={i === at ? 'on' : ''}
            aria-pressed={i === at}
            onClick={() => setAt(i)}
          >
            {x.ask}
          </button>
        ))}
      </nav>
      <h3>{q.ask}</h3>
      {q.key === 'shape' && <Shape d={d} />}
      <Sides q={q} />
      {q.log.length > 0 ? (
        <ol className="ev">
          {q.log.map((x, i) => (
            <li key={i}>
              <time>{x.y}</time>
              <span>
                <Rich s={x.s} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="hint">Nobody has said anything dangerous about this yet.</p>
      )}
    </div>
  );
}
