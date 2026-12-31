// A small card about one thing on the map. It moves along with it.
import { SAY } from '../../words/screen';
import { useEffect, type RefObject } from 'react';
import { E, useEngine } from '../engine';
import { Rich, show } from '../Inspector';
import { pick, setFollow, usePicked } from './pick';
import '../css/map.css';

export function Card({ at }: { at: RefObject<HTMLDivElement | null> }) {
  useEngine();
  const p = usePicked();
  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') pick(null);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  if (!p || E.screen !== 'play') return null;
  const { thing, told } = p;
  const own = typeof thing.lines === 'function' ? thing.lines() : thing.lines;
  const lines = [...own, ...(told?.lines ?? [])];
  const stop = (ev: React.SyntheticEvent) => ev.stopPropagation();
  return (
    <div
      ref={at}
      className="thing"
      role="dialog"
      aria-label={thing.name}
      onPointerDown={stop}
      onPointerMove={stop}
      onPointerUp={stop}
    >
      <button className="shut" aria-label={SAY.close} onClick={() => pick(null)}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 2l8 8M10 2l-8 8" />
        </svg>
      </button>
      <b>{told?.name ?? thing.name}</b>
      {told?.name && <em>{thing.name}</em>}
      <ul>
        {lines.map((l, i) => (
          <li key={`${i}${l}`}>
            <Rich s={l} />
          </li>
        ))}
      </ul>
      {p.lost && <p>It has gone out of sight.</p>}
      <div className="acts">
        {thing.at && !p.lost && (
          <button aria-pressed={p.follow} onClick={() => setFollow(!p.follow)}>
            {p.follow ? SAY.stopFollowing : SAY.follow}
          </button>
        )}
        {thing.page && <button onClick={() => show(thing.page!.sel)}>{thing.page.say}</button>}
        {thing.go && <button onClick={thing.go}>More</button>}
      </div>
    </div>
  );
}
