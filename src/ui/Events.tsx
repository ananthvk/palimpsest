// The world's news of record, beside the map on screens with room for it: only what future schoolchildren will have to learn.
import { SAY } from '../words/screen';
import { useState } from 'react';
import { openEvent } from './Event';
import { useEngine } from './engine';
import { on, useSettings } from './settings';
import { Rich } from './Inspector';
import type { Ev, EvKind } from '../sim/types';

/** One small sign for each kind of event, drawn in a 20-unit box. */
export const SIGN: Record<EvKind, { d: string; c: string }> = {
  state: { d: 'M5 17V3M5 4l10 2.6L5 10', c: '#2b6f73' },
  war: { d: 'M4 4l11 11M16 4L5 15M3.5 13.5l3 3M16.5 13.5l-3 3', c: '#a8324a' },
  ruler: { d: 'M3 15V6l4 4 3-6 3 6 4-4v9z', c: '#a5761a' },
  faith: {
    d: 'M10 2.5c3 3.4 4.4 5.7 4.4 8.3a4.4 4.4 0 0 1-8.8 0c0-1.6.7-2.8 1.9-4 .3 1.4.9 2 1.7 2.3C8.9 6.8 9 4.7 10 2.500zM6 17.500h8',
    c: '#7a4f9a',
  },
  culture: { d: 'M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c.4-4 2.6-6 6-6s5.6 2 6 6', c: '#48744f' },
  tech: { d: 'M7 13.500a5 5 0 1 1 6 0V15H7zM8 17.500h4', c: '#a5761a' },
  city: { d: 'M3 17V9l4-3 4 3v8M11 17V5h6v12M2 17h16', c: '#2b6f73' },
  nature: { d: 'M2 16L8 5l4 7 2-3 4 7z', c: '#6b5a48' },
  trade: { d: 'M3 13h14l-2.5 4h-9zM10 13V3l5 7h-5', c: '#31688a' },
  god: {
    d: 'M2 10c4-6 12-6 16 0-4 6-12 6-16 0zM10 12.400a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.800z',
    c: '#a8324a',
  },
  era: { d: '', c: '#16313b' },
};
export const Sign = ({ k }: { k: EvKind }) => (
  <svg className="sign" viewBox="0 0 20 20" aria-hidden="true" style={{ color: SIGN[k].c }}>
    <path
      d={SIGN[k].d}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
/** Newest first. Quiet beginnings let lesser news in, so the list is never bare. */
export function headlines(evs: Ev[], year: number, n: number): Ev[] {
  const top: Ev[] = [];
  const less: Ev[] = [];
  let i = evs.length - 1;
  while (i >= 0 && evs[i].y > year) i--;
  for (; i >= 0 && top.length < n && year - evs[i].y < 900; i--) {
    const e = evs[i];
    if (e.k === 'era') continue;
    if (e.i >= 3) top.push(e);
    else if (e.i === 2 && less.length < 6) less.push(e);
  }
  return top.length >= 6 ? top : [...top, ...less.slice(0, 6 - top.length)].sort((a, b) => b.y - a.y);
}
const KEY = 'elsewhen-events';
export function Events({ all }: { all: () => void }) {
  const e = useEngine();
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const flip = () => {
    setOpen(!open);
    try {
      localStorage.setItem(KEY, open ? 'off' : 'on');
    } catch {
      /* private window */
    }
  };
  useSettings();
  if (!on('events')) return null;
  const year = Math.round(e.year);
  const list = open ? headlines(e.evs, year, 24) : [];
  let age = '';
  return (
    <section className={`events ${open ? '' : 'shut'}`} aria-label={SAY.worldEvents}>
      <header>
        <h3>{SAY.worldEvents}</h3>
        <button onClick={flip} aria-expanded={open}>
          {open ? SAY.hide : 'Show'}
        </button>
      </header>
      {open &&
        (list.length ? (
          <ol>
            {list.map((v, i) => {
              const a = [...e.eras].reverse().find(q => q.y <= v.y)?.n ?? '';
              const head = a !== age ? a : '';
              age = a;
              return (
                <li key={`${v.y}${v.s}`} className={i === 0 && year - v.y < 3 ? 'new' : ''}>
                  {head && <h4>{head}</h4>}
                  <button className="at" title={SAY.openEvent} onClick={() => openEvent(v)}>
                    <Sign k={v.k} />
                    <time>{v.y}</time>
                  </button>
                  <p>
                    <Rich s={v.s} />
                  </p>
                </li>
              );
            })}
            <li className="rest">
              <button className="all" onClick={all}>
                Every event so far
              </button>
            </li>
          </ol>
        ) : (
          <p className="soft">Nothing yet that anyone will remember. Press Play.</p>
        ))}
    </section>
  );
}
