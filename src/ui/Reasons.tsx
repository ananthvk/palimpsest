// Why something happened: the causes that decided it, how much each weighed, and what stands behind each of them.
// Every earlier event that kept causes of its own can be opened in place, so a fall can be followed back for centuries.
import { SAY } from '../words/screen';
import { useState } from 'react';
import type { Ev } from '../sim/types';
import { reasons } from '../game/reasons';
import { Rich } from './Inspector';
import { E, useEngine } from './engine';
import { openEvent } from './Event';
import './css/reasons.css';

const NEAR = 4.5;
/** Deeper than this the trail is a thread of its own, and is read by opening the event. */
const DEEP = 5;
const near = (a: number, b: number) => Math.hypot(E.m!.sx[a] - E.m!.sx[b], E.m!.sy[a] - E.m!.sy[b]) < NEAR;
const nameOf = (id: number) => E.pols.get(id)?.name ?? 'a realm';

export function Reasons({ e, deep = 0 }: { e: Ev; deep?: number }) {
  useEngine();
  if (!e.why) return null;
  const list = reasons(e, E.evs, nameOf, near);
  return (
    <ul className="reasons">
      {list.map(r => (
        <li key={r.key}>
          <p className="cause">
            <span className="share" style={{ '--n': `${r.share}%` } as React.CSSProperties} aria-hidden />
            <span>
              <Rich s={r.s} />
              <small> {r.share}%</small>
            </span>
          </p>
          {r.behind.map(o => (
            <Behind key={`${o.y}${o.s}`} e={o} deep={deep} />
          ))}
        </li>
      ))}
    </ul>
  );
}
function Behind({ e, deep }: { e: Ev; deep: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="earlier">
      <p>
        <button className="when" title={SAY.openEvent} onClick={() => openEvent(e)}>
          {e.y}
        </button>
        <span>
          <Rich s={e.s} />
          {e.why && deep < DEEP && (
            <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? 'Enough' : 'Why?'}
            </button>
          )}
        </span>
      </p>
      {open && <Reasons e={e} deep={deep + 1} />}
    </div>
  );
}
/** What decided the end of a realm, on its own page. */
export function LastDay({ id, died }: { id: number; died: number }) {
  const e = useEngine();
  const last = e.evs.filter(
    x => x.why && (x.why.by === id || x.why.of === id) && x.y <= died && x.y >= died - 1,
  );
  const fall = last[last.length - 1];
  if (!fall) return null;
  return (
    <section>
      <h3>Why it fell</h3>
      <p>
        <Rich s={fall.s} />
      </p>
      <Reasons e={fall} />
    </section>
  );
}
