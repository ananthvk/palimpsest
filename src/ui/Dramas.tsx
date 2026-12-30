// The stories that the history holds: a list of the best, and an outline of each to write from.
import type { Drama } from '../game/dramas';
import { E, useEngine } from './engine';
import type { Sel } from './engine';
import { saveText } from './export';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import './css/dramas.css';

/** Opens the list of stories. */
export const openDramas = () => E.select({ kind: 'drama', id: 0 });
/** The history changes slowly enough that asking again every quarter of a century will do. */
const EVERY = 25;
const span = (a: { from: number; to: number }) => (a.to > a.from ? `${a.from} to ${a.to}` : `${a.from}`);
/** The lines of the chronicle that belong to a part of a story, the weightiest first, then in order. */
function lines(d: Drama, from: number, to: number) {
  const about = E.evs.filter(e => e.y >= from && e.y <= to && d.tags.some(t => e.s.includes(t)));
  return about
    .sort((a, b) => b.i - a.i || a.y - b.y)
    .slice(0, 7)
    .sort((a, b) => a.y - b.y);
}
const plain = (s: string) => s.replace(/\[\[\w+?\|([^\]]*)\]\]/g, '$1');
/** The whole outline as text that can be pasted into anything. */
function outline(d: Drama) {
  const out = [`# ${d.title}`, `${d.kind}, ${span(d)}`, `${plain(d.line)}.`, '## Who is in it'];
  out.push(d.cast.map(c => `- ${plain(c.who)}: ${plain(c.what)}.`).join('\n'));
  for (const a of d.acts) {
    out.push(`## ${a.name} (${span(a)})`, `${plain(a.text)}.`);
    const own = lines(d, a.from, a.to);
    if (own.length) out.push(own.map(e => `- ${e.y}. ${plain(e.s)}`).join('\n'));
  }
  out.push('## What it turns on', d.asks, '## Whose eyes', d.eyes.map(x => `- ${plain(x)}`).join('\n'));
  return `${out.join('\n\n')}\n`;
}
export function DramaPage({ s }: { s: Sel }) {
  useEngine();
  const all = useAnswer<Drama[]>('dramas', 0, EVERY);
  const kept = useKept(all, s.id);
  return s.id && kept ? <Outline d={kept} /> : <List all={all} />;
}
const open = new Map<number, Drama>();
/** An opened story stays open even when the history has moved on and likes others better. */
function useKept(all: Drama[] | null, id: number) {
  const now = all?.find(d => d.id === id);
  if (now) open.set(id, now);
  return now ?? open.get(id);
}
function List({ all }: { all: Drama[] | null }) {
  return (
    <>
      <header>
        <h2>Stories in this history</h2>
        <p>
          Nobody wrote these. They happened, and they have the shape of a story. Each comes with its people,
          its turns and the lines of the chronicle to write from.
        </p>
      </header>
      {all && !all.length && (
        <p>Nothing yet that would fill a book. Give it a few centuries, or follow a life.</p>
      )}
      <ul className="dramas">
        {all?.map(d => (
          <li key={d.key}>
            <button onClick={() => E.select({ kind: 'drama', id: d.id! })}>
              <b>{d.title}</b>
              <small>
                {d.kind}, {span(d)}
              </small>
              <span>{plain(d.line)}.</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
function Outline({ d }: { d: Drama }) {
  return (
    <>
      <header>
        <h2>{d.title}</h2>
        <p>
          {d.kind}, {span(d)}
        </p>
      </header>
      <p className="dramaline">
        <Rich s={`${d.line}.`} />
      </p>
      <section>
        <h3>Who is in it</h3>
        <ul className="dramacast">
          {d.cast.map((c, i) => (
            <li key={i}>
              <b>
                <Rich s={c.who} />
              </b>
              <span>
                <Rich s={c.what} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      {d.acts.map(a => (
        <section key={a.name} className="act">
          <h3>
            {a.name} <span>{span(a)}</span>
          </h3>
          <p>
            <Rich s={`${a.text}.`} />
          </p>
          <ul>
            {lines(d, a.from, a.to).map((e, i) => (
              <li key={i}>
                {e.y}. <Rich s={e.s} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h3>What it turns on</h3>
        <p className="dramaline">{d.asks}</p>
      </section>
      <section>
        <h3>Whose eyes to see it with</h3>
        <ul className="dramacast">
          {d.eyes.map(x => (
            <li key={x}>
              <Rich s={x} />
            </li>
          ))}
        </ul>
      </section>
      <div className="paces">
        <button onClick={() => saveText(outline(d), d.title)}>Save the outline</button>
        <button onClick={openDramas}>All stories</button>
      </div>
    </>
  );
}
