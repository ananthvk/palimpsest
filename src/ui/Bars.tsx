// The bars around the map: year and numbers above, map layers, and time controls.
import { NAME } from '../sim/words/names';
import { SAY } from '../words/screen';
import { contest } from './god';
import { SheetKey } from './SheetKey';
import { useEffect, useRef, useState } from 'react';
import { settled } from './Trial';
import { E, useEngine } from './engine';
import { LEGEND, MODES, type MapMode } from '../render/paint';
import { Icons } from './Icons';
import { RuleKey } from './Rule';
import { millions } from './text';
import { sound } from './sound';
import { Speed } from './Speed';
import { SettingsIcon, showSettings } from './Settings';

const SPEEDS = [
  { s: 2, n: 'Slow' },
  { s: 8, n: 'Steady' },
  { s: 30, n: SAY.fast },
  { s: 1000, n: 'Fastest' },
];
/** The four buttons also start time. The slider and the box only set the speed. */
const start = (s: number) => {
  E.pace(s);
  E.run(s);
};
/** Layers with a key of named colours, and how many of them are worth listing. */
const SHEETS: Partial<Record<MapMode, number>> = { money: 6, climate: 5, goods: 8 };
export function TopBar({ menu }: { menu: () => void }) {
  const e = useEngine();
  const s = e.f?.stats;
  const past = e.view !== null;
  return (
    <header className="top">
      <button className="brand" onClick={menu} aria-label={SAY.menu}>
        {SAY.title}
      </button>
      <div className="year">
        <b>Year {Math.round(e.year)}</b>
        <span>
          {past ? (
            <>
              {/* A phone drops the name of the age, which would push the year under the maps. */}
              <span className="pastage">
                {[...e.eras].reverse().find(q => q.y <= e.year)?.n ?? NAME.firstAge},{' '}
              </span>
              looking back
            </>
          ) : (
            e.f?.era
          )}
        </span>
        {e.speed > 0 && e.speed <= 1 && (
          <i className="passing" key={e.f?.year} style={{ animationDuration: `${1 / e.speed}s` }} />
        )}
      </div>
      {s && !past && (
        <ul className="stats">
          <li>
            <b>{millions(s.pop)}</b> people
          </li>
          <li>
            <b>{s.states}</b> {s.states === 1 ? 'realm' : 'realms'}
          </li>
          <li>
            <b>{s.wars}</b> {s.wars === 1 ? 'war' : 'wars'}
          </li>
        </ul>
      )}
      {e.follow && !past && (
        <span className="followed">
          <button
            onClick={() => {
              E.select(e.follow);
              const p = e.follow?.kind === 'polity' ? E.pols.get(e.follow.id) : null;
              if (p) E.go(p.cap);
            }}
          >
            {SAY.following} {e.nameOf(e.follow)}
          </button>
          <button aria-label={SAY.stopFollowing} onClick={() => E.setFollow(null)}>
            Stop
          </button>
        </span>
      )}
      {past && (
        <div className="pastbar">
          <button onClick={() => E.scrub(null)}>Return to year {e.f?.year}</button>
          {!e.f?.game && !contest(e.f) && settled() && (
            <button className="strong" onClick={() => E.branch(Math.round(e.year))}>
              Rewind history to here
            </button>
          )}
          {!e.f?.game && !contest(e.f) && settled() && (
            <button
              title="The same world, but chance falls differently from here"
              onClick={() => E.branch(Math.round(e.year), 1 + Math.floor(Math.random() * 1e6))}
            >
              Rewind with new luck
            </button>
          )}
        </div>
      )}
    </header>
  );
}
export function Modes() {
  const e = useEngine();
  const m = MODES.find(x => x.key === e.mode)!;
  const L = LEGEND[e.mode];
  const row = useRef<HTMLDivElement>(null);
  // A mouse cannot slide a row with no scrollbar, so buttons at its ends say there is more and take you there.
  const [more, setMore] = useState({ back: false, on: false });
  const measure = () => {
    const r = row.current;
    if (!r) return;
    const back = r.scrollLeft > 4;
    const on = r.scrollLeft + r.clientWidth < r.scrollWidth - 4;
    if (back !== more.back || on !== more.on) setMore({ back, on });
  };
  const slide = (way: number) =>
    row.current?.scrollBy({ left: way * row.current.clientWidth * 0.7, behavior: 'smooth' });
  useEffect(() => {
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  });
  // The row slides when there are more layers than room. The chosen one is always brought into view.
  useEffect(() => {
    row.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [e.mode]);
  return (
    <nav className="modes" aria-label="Map layers">
      <section className="maprow">
        <Icons />
        <section className="maps">
          {more.back && (
            <button className="slide back" aria-label="Earlier maps" onClick={() => slide(-1)}>
              ‹
            </button>
          )}
          {more.on && (
            <button className="slide on" aria-label="More maps" onClick={() => slide(1)}>
              ›
            </button>
          )}
          <div
            ref={row}
            onScroll={measure}
            onWheel={x => {
              if (Math.abs(x.deltaY) > Math.abs(x.deltaX)) x.currentTarget.scrollLeft += x.deltaY;
            }}
          >
            {MODES.map((x, i) => (
              <button
                key={x.key}
                title={i < 10 ? `Key ${(i + 1) % 10}` : 'Keys , and . step through the layers'}
                aria-pressed={x.key === e.mode}
                onClick={() => E.setMode(x.key)}
              >
                {x.name}
              </button>
            ))}
          </div>
        </section>
      </section>
      <p>
        {m.note}
        {e.mode === 'rule' && <RuleKey />}
        {SHEETS[e.mode] && <SheetKey most={SHEETS[e.mode]!} />}
        {L && (
          <span className="legend">
            {L.lo}
            <i
              style={{
                background: `linear-gradient(90deg,${L.stops.map(c => `rgb(${c.map(Math.round).join(',')})`).join(',')})`,
              }}
            />
            {L.hi}
          </span>
        )}
      </p>
    </nav>
  );
}
export function Transport() {
  const e = useEngine();
  const g = e.f?.game;
  const stop = (!!g && g.phase !== 'live') || e.f?.pan?.phase === 'choose';
  return (
    <div className="transport">
      <button className="play" disabled={stop || !!e.progress} onClick={() => E.toggle()}>
        {e.speed ? SAY.pause : SAY.play}
      </button>
      {SPEEDS.map(x => (
        <button key={x.s} disabled={stop} aria-pressed={e.speed === x.s} onClick={() => start(x.s)}>
          {x.n}
        </button>
      ))}
      <Speed off={stop} />
      <button
        className="replay"
        disabled={!!e.progress}
        onClick={() => (e.playing ? E.scrub(null) : E.replay())}
      >
        {e.playing ? 'Stop replay' : 'Replay'}
      </button>
      <button className="replay" aria-pressed={sound.on} onClick={() => sound.toggle()}>
        {SAY.sound}
      </button>
      <button
        className="gear"
        aria-label={SAY.settings}
        title={SAY.settings}
        onClick={() => showSettings(true)}
      >
        <SettingsIcon />
      </button>
    </div>
  );
}
