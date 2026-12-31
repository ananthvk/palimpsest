// One event, opened: what happened, where, who was involved, what led to it and what came of it. All of it is read back
// from the chronicle and the recorded map, so it can only say what was so.
import { SAY } from '../words/screen';
import { Fragment, useState } from 'react';
import type { Ev } from '../sim/types';
import { css } from '../render/paint';
import { SIGN, Sign } from './Events';
import { Go, Rich, show } from './Inspector';
import { E, CLOSE, useEngine, type Sel } from './engine';
import { Reasons } from './Reasons';
import { millions } from './text';
import './css/event.css';

/** Years to look back for causes and ahead for what followed, and how many of each to tell. */
const BEFORE = { years: 90, most: 7 };
const AFTER = { years: 120, most: 9 };
/** Provinces round about that count as the same place. */
const NEAR = 4.5;
const KINDS: Record<string, Sel['kind']> = {
  p: 'polity',
  c: 'culture',
  r: 'religion',
  t: 'city',
  b: 'beast',
};
const LINK = /\[\[(\w)(\d+)\|([^\]]+)\]\]/g;

/** A number for an event that stays the same however long the chronicle grows. */
export function eventId(e: Ev): number {
  let h = 7;
  for (let i = 0; i < e.s.length; i++) h = (Math.imul(h, 31) + e.s.charCodeAt(i)) >>> 0;
  return e.y * 65536 + (h & 65535);
}
export const openEvent = (e: Ev) => {
  show({ kind: 'event', id: eventId(e) });
  if (e.c >= 0) E.go(e.c, CLOSE.thing);
};
const links = (s: string) => [...s.matchAll(LINK)].map(m => ({ tag: m[1] + m[2], letter: m[1], id: +m[2] }));
const far = (a: number, b: number) => Math.hypot(E.m!.sx[a] - E.m!.sx[b], E.m!.sy[a] - E.m!.sy[b]);

/** How strongly another event belongs with this one: shared names count most, then the same place. */
function bond(e: Ev, tags: Set<string>, x: Ev): number {
  const shared = links(x.s).filter(l => tags.has(l.tag)).length;
  const close = e.c >= 0 && x.c >= 0 && far(e.c, x.c) < NEAR ? 0.8 : 0;
  return shared || close ? shared * 1.5 + close + x.i * 0.5 : 0;
}
function around(e: Ev, from: number, to: number, most: number): Ev[] {
  const tags = new Set(links(e.s).map(l => l.tag));
  return E.evs
    .filter(x => x !== e && x.k !== 'era' && x.y >= from && x.y <= to && x.s !== e.s)
    .map(x => ({ x, b: bond(e, tags, x) - Math.abs(x.y - e.y) / 80 }))
    .filter(q => q.b > 0.5)
    .sort((a, b) => b.b - a.b)
    .slice(0, most)
    .map(q => q.x)
    .sort((a, b) => a.y - b.y);
}
/** Provinces and people of a realm in the record nearest to a year. */
function sizeAt(pol: number, year: number): { cells: number; pop: number } {
  const a = E.ar.pols[E.ar.index(year)];
  for (let i = 0; a && i < a.length; i += 3) if (a[i] === pol) return { cells: a[i + 1], pop: a[i + 2] };
  return { cells: 0, pop: 0 };
}
export function Lines({ list }: { list: Ev[] }) {
  return (
    <ol className="ev told">
      {list.map((x, i) => (
        <li key={i} className={`i${x.i}`}>
          <button className="when" title={SAY.openEvent} onClick={() => openEvent(x)}>
            {x.y}
          </button>
          <span>
            <Rich s={x.s} />
          </span>
        </li>
      ))}
    </ol>
  );
}
export function EventPage({ s }: { s: Sel }) {
  const e = useEngine();
  const v = e.evs.find(x => eventId(x) === s.id);
  if (!v) return <p>The chronicle has lost this page.</p>;
  const before = around(v, v.y - BEFORE.years, v.y, BEFORE.most).filter(
    x => x.y < v.y || E.evs.indexOf(x) < E.evs.indexOf(v),
  );
  const after = around(v, v.y, v.y + AFTER.years, AFTER.most).filter(x => !before.includes(x));
  const age = [...e.eras].reverse().find(q => q.y <= v.y)?.n;
  const who = [...new Map(links(v.s).map(l => [l.tag, l])).values()];
  return (
    <>
      <header className="event">
        <p className="kind" style={{ color: SIGN[v.k].c }}>
          <Sign k={v.k} /> Year {v.y}
          {age ? `, ${age.replace(/^The /, 'the ')}` : ''}
        </p>
        <h2 className="line">
          <Rich s={v.s} />
        </h2>
      </header>
      {v.c >= 0 && <Place v={v} />}
      {who.length > 0 && (
        <section>
          <h3>Who was in it</h3>
          {who.map(l => (
            <Fragment key={l.tag}>
              <Who letter={l.letter} id={l.id} year={v.y} />
            </Fragment>
          ))}
        </section>
      )}
      {v.why && (
        <section>
          <h3>Why it happened</h3>
          <Reasons e={v} />
        </section>
      )}
      {before.length > 0 && (
        <section>
          <h3>{v.why ? 'What came before' : 'What led to it'}</h3>
          <Lines list={before} />
        </section>
      )}
      <section>
        <h3>What followed</h3>
        {after.length ? (
          <Lines list={after} />
        ) : (
          <p>
            {(e.f?.year ?? 0) - v.y < 25
              ? 'It is too soon to say.'
              : 'Nothing that anyone wrote down. The world went on.'}
          </p>
        )}
      </section>
      <button
        onClick={() => {
          E.scrub(v.y);
          if (v.c >= 0) E.go(v.c, CLOSE.thing);
        }}
      >
        See the world as it was that year
      </button>
    </>
  );
}
/** Where it happened, and whose land that was at the time. */
function Place({ v }: { v: Ev }) {
  const l = E.ar.years.length ? E.ar.at(E.ar.index(v.y)) : null;
  if (!l || !E.m?.land[v.c]) return null;
  const town = [...E.cities.values()]
    .filter(c => c.founded <= v.y && (!c.dead || c.dead >= v.y))
    .map(c => ({ c, d: far(c.cell, v.c) }))
    .sort((a, b) => a.d - b.d)[0];
  const [own, cul, rel] = [l.own[v.c], l.cul[v.c], l.rel[v.c]];
  return (
    <section>
      <h3>Where</h3>
      <p>
        {town && town.d < 9 ? (
          <>
            {town.d < 0.8 ? 'At ' : 'Near '}
            <Go k="city" id={town.c.id}>
              {E.cityName(town.c, v.y)}
            </Go>
            ,{' '}
          </>
        ) : (
          'Far from any town, '
        )}
        {own ? (
          <>
            in land held by <Rich s={E.realm(own, v.y)} />
          </>
        ) : (
          'in land that no one ruled'
        )}
        . The people there were{' '}
        <Go k="culture" id={cul}>
          {E.culs.get(cul)?.name ?? 'forgotten'}
        </Go>
        . Their faith was{' '}
        <Go k="religion" id={rel}>
          {E.rels.get(rel)?.name ?? 'an old one'}
        </Go>
        .
      </p>
    </section>
  );
}
/** One of those named in it, as they were then and what became of them. */
function Who({ letter, id, year }: { letter: string; id: number; year: number }) {
  if (letter === 'p') {
    const p = E.pols.get(id);
    if (!p) return null;
    const [was, then] = [sizeAt(id, year), sizeAt(id, year + 30)];
    const old = (E.f?.year ?? 0) >= year + 30;
    const turn =
      !old || !was.cells
        ? ''
        : p.died && p.died <= year + 30
          ? ` It was gone by ${p.died}.`
          : then.cells > was.cells * 1.25
            ? ` Thirty years on it held ${then.cells}.`
            : then.cells < was.cells * 0.8
              ? ` Thirty years on it held only ${then.cells}.`
              : '';
    return (
      <div className="who">
        <i className="sw" style={{ background: css(p.color) }} />
        <p>
          <Go k="polity" id={id}>
            {E.polName(id, year)}
          </Go>
          {year > p.born ? `, ${year - p.born} years old, ` : ', newly founded, '}
          {was.cells
            ? `held ${was.cells} provinces and ${millions(was.pop)} people.`
            : 'held almost nothing.'}
          {turn}
        </p>
      </div>
    );
  }
  const it =
    letter === 'c'
      ? E.culs.get(id)
      : letter === 'r'
        ? E.rels.get(id)
        : letter === 't'
          ? E.cities.get(id)
          : undefined;
  if (!it) return null;
  const [born, died] = 'founded' in it ? [it.founded, it.dead] : [it.born, it.died];
  const word = letter === 'c' ? 'a people' : letter === 'r' ? 'a faith' : 'a town';
  const fate = died ? (letter === 't' ? `, abandoned in ${died}` : `, gone since ${died}`) : '';
  return (
    <div className="who">
      <i className="sw" style={{ background: 'color' in it ? css(it.color) : '#8d9a96' }} />
      <p>
        <Go k={KINDS[letter]} id={id}>
          {it.name}
        </Go>
        , {word} {year > born ? `${year - born} years old at the time` : 'that began with it'}
        {fate}.
      </p>
    </div>
  );
}
const FEW = 10;
const MANY = 200;
/** The events about one thing, newest first: a few, and on request the rest. */
export function PastOf({ tag }: { tag: string }) {
  const e = useEngine();
  const [all, setAll] = useState(false);
  const list = e.evs
    .filter(x => (e.then === null || x.y <= e.then) && x.s.includes(`[[${tag}|`))
    .slice(-MANY)
    .reverse();
  if (!list.length) return null;
  return (
    <details open>
      <summary>In the chronicle</summary>
      <Lines list={all ? list : list.slice(0, FEW)} />
      {!all && list.length > FEW && (
        <button onClick={() => setAll(true)}>
          Show {list.length - FEW} more
        </button>
      )}
    </details>
  );
}
