import { openDramas } from './Dramas';
import { RulesPage } from './Rules';
import { openLives } from './Lives';
import { Watch, WatchKey } from './Watch';
import { stopWatching, watching } from './watching';
import { contest, payer } from './god';
import { HeavenPanel } from './Heaven';
import { TrialPanel, settled } from './Trial';
import { Legend } from './Legend';
import { Suspense, useEffect, useState } from 'react';
import { later } from './later';
import { E, decode, makeSave, useEngine } from './engine';
import { drop, keep as keepWorld } from './worlds';
import { MapView } from './MapView';
import { Timeline } from './Timeline';
import { Events } from './Events';
import { Inspector, Rich } from './Inspector';
import { OraclePanel } from './Oracle';
import { PantheonPanel } from './Pantheon';
import { MODES } from '../render/paint';
import type { Shape } from '../sim/terrain';
import { Title } from './Title';
import { Armed, Laws, Powers } from './Powers';
import { Menu } from './Menu';
import { SettingsPanel } from './Settings';
import { on, useSettings } from './settings';
import { Modes, TopBar, Transport } from './Bars';
import { Books, Chronicle, Epitaph } from './Books';

const CityMap = later(() => import('./CityMap'));
const Encyclopedia = later(() => import('./Encyclopedia'));
/** Keys belong to whatever is being typed in. A slider wants only its arrows, so Space still plays and pauses. */
const typing = (t: HTMLElement) =>
  /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && (t as HTMLInputElement).type !== 'range';
/** A game that is lost or won is not offered again on the title page. */
const finished = () =>
  E.f?.game?.phase === 'over' ||
  E.f?.game?.phase === 'won' ||
  contest(E.f)?.phase === 'won' ||
  contest(E.f)?.phase === 'lost';
/** Milliseconds between two times that the world is written down by itself. */
const KEEP_EVERY = 25000;
export function App() {
  const e = useEngine();
  const [tab, setTab] = useState<
    'none' | 'powers' | 'laws' | 'chronicle' | 'menu' | 'books' | 'ency' | 'rules'
  >('none');
  const [fold, setFold] = useState(false);
  useEffect(() => {
    const h = decode(location.hash.slice(1));
    if (h && location.hash.length > 4) E.start(h, 'play');
    else {
      E.start(
        makeSave(
          Math.floor(Math.random() * 1e9),
          (['continents', 'inland sea', 'two worlds'] as Shape[])[Math.floor(Math.random() * 3)],
          0,
          'sandbox',
        ),
        'title',
      );
    }
  }, []);
  // A new world begins with a clear table. An open book would hide the first question the game asks.
  useEffect(() => setTab('none'), [e.save, e.screen]);
  useEffect(() => {
    if (e.screen === 'title' && e.f && !e.progress && !e.speed && !e.pane) E.run(6);
  });
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (E.screen === 'title' || typing(ev.target as HTMLElement)) return;
      if (ev.key === ' ' && (ev.target as HTMLElement).tagName !== 'BUTTON') {
        ev.preventDefault();
        E.toggle();
      } else if (ev.key >= '0' && ev.key <= '9') {
        const m = MODES[(+ev.key + 9) % 10];
        if (m) E.setMode(m.key);
      } else if (ev.key === ',' || ev.key === '.') {
        // There are more layers than digits, so these two step through all of them.
        const at = MODES.findIndex(m => m.key === E.mode) + (ev.key === '.' ? 1 : -1);
        E.setMode(MODES[(at + MODES.length) % MODES.length].key);
      } else if (ev.key === 'Escape') {
        if (watching()) stopWatching();
        else if (E.busy) E.arm(null);
        else if (E.sel) E.select(null);
        else setTab('none');
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    const keep = () => {
      if (
        E.screen === 'play' &&
        E.f &&
        !E.progress &&
        E.f.year > 0 &&
        E.f.pan?.phase !== 'choose' &&
        !finished()
      ) {
        void keepWorld();
      } else if (E.screen === 'play' && finished()) {
        if (E.world) void drop(E.world.id);
      }
    };
    const t = setInterval(keep, KEEP_EVERY);
    addEventListener('visibilitychange', keep);
    return () => {
      clearInterval(t);
      removeEventListener('visibilitychange', keep);
    };
  }, []);
  const pn = e.f?.pan?.phase === 'live' ? e.f.pan : null;
  const asks = pn ? (pn.prayers?.length ?? 0) + (pn.offer ? 1 : 0) : 0;
  const right = e.sel
    ? 'insp'
    : tab === 'chronicle'
      ? 'chron'
      : e.f?.game || contest(e.f) || e.save?.trial || e.save?.mode === 'gods'
        ? 'oracle'
        : '';
  return (
    <div
      className={`app ${e.screen} ${e.mode === 'night' && e.screen === 'play' ? 'dark' : ''} ${tab === 'powers' || tab === 'laws' ? 'casting' : ''} ${watching() ? 'watching' : ''}`}
    >
      <MapView />
      <SettingsPanel />
      {e.screen === 'title' ? (
        <Title />
      ) : (
        <>
          <TopBar menu={() => setTab(tab === 'menu' ? 'none' : 'menu')} />
          <Modes />
          <div className="left">
            <div className="tabs">
              {!e.f?.game && !contest(e.f) && !e.save?.trial && e.save?.mode !== 'gods' && <WatchKey />}
              <button
                className={`tabbtn ${tab === 'powers' ? 'on' : ''}`}
                aria-expanded={tab === 'powers'}
                onClick={() => setTab(tab === 'powers' ? 'none' : 'powers')}
              >
                Powers{e.f?.game && <em>{e.f.game.inf}</em>}
                {payer(e.f) && <em>{Math.floor(payer(e.f)!.power)}</em>}
              </button>
              <button
                className={`tabbtn ${tab === 'chronicle' ? 'on' : ''}`}
                aria-expanded={tab === 'chronicle'}
                onClick={() => {
                  E.select(null);
                  setTab(tab === 'chronicle' ? 'none' : 'chronicle');
                }}
              >
                Chronicle
              </button>
              <button className="tabbtn" onClick={() => setTab('books')}>
                Book of ages
              </button>
              <button className="tabbtn" onClick={() => setTab('ency')}>
                Encyclopedia
              </button>
              <button className="tabbtn" onClick={() => openLives()}>
                Lives
              </button>
              {!!e.save?.stars?.length && (
                <button className="tabbtn" onClick={() => E.select({ kind: 'stars', id: 0 })}>
                  Favourites
                </button>
              )}
              <button className="tabbtn" onClick={openDramas}>
                Stories
              </button>
              {(e.f?.game || contest(e.f) || !settled()) && (
                <button className="tabbtn" onClick={() => setTab('rules')}>
                  Laws
                </button>
              )}
              {!e.f?.game && !contest(e.f) && settled() && (
                <button
                  className={`tabbtn ${tab === 'laws' ? 'on' : ''}`}
                  aria-expanded={tab === 'laws'}
                  onClick={() => setTab(tab === 'laws' ? 'none' : 'laws')}
                >
                  Laws
                </button>
              )}
            </div>
            {tab === 'laws' && !e.f?.game && !contest(e.f) && settled() && (
              <Laws all={() => setTab('rules')} />
            )}
            {tab === 'powers' && (
              <Powers
                done={() => {
                  if (innerWidth <= 860) setTab('none');
                }}
              />
            )}
            {tab !== 'powers' && tab !== 'laws' && (
              <Events
                all={() => {
                  E.select(null);
                  setTab('chronicle');
                }}
              />
            )}
          </div>
          {right && (
            <aside
              key={right === 'oracle' ? `${contest(e.f)?.phase ?? e.f?.game?.phase}` : right}
              className={`right ${right} ${fold && right === 'oracle' ? 'folded' : ''}`}
            >
              {right === 'oracle' && (
                <button className="fold" aria-expanded={!fold} onClick={() => setFold(!fold)}>
                  {fold ? `Show${asks ? `, ${asks} waiting` : ''}` : 'Hide'}
                </button>
              )}
              {right === 'insp' ? (
                <Inspector />
              ) : right === 'chron' ? (
                <Chronicle />
              ) : e.save?.mode === 'gods' ? (
                <HeavenPanel />
              ) : e.f?.pan && !e.f.pan.free ? (
                <PantheonPanel />
              ) : e.f?.game ? (
                <OraclePanel />
              ) : (
                <TrialPanel />
              )}
            </aside>
          )}
          {e.epitaph && <Epitaph />}
          <Legend />
          <Notes />
          <Watch />
          <Hints />
          <Armed />
          <footer>
            <Transport />
            <Timeline />
          </footer>
          {tab === 'ency' && e.m && (
            <Suspense fallback={null}>
              <Encyclopedia close={() => setTab('none')} />
            </Suspense>
          )}
          {e.plan > 0 && (
            <Suspense fallback={null}>
              <CityMap
                key={e.plan}
                id={e.plan}
                close={() => {
                  E.plan = 0;
                  E.planYear = 0;
                  E.bump();
                }}
              />
            </Suspense>
          )}
          {tab === 'rules' && <RulesPage close={() => setTab('none')} />}
          {tab === 'books' && <Books close={() => setTab('none')} />}
          {tab === 'menu' && <Menu close={() => setTab('none')} />}
          {e.progress && <Loading />}
        </>
      )}
    </div>
  );
}
function Loading() {
  const p = useEngine().progress!;
  return (
    <div className="loading" role="status">
      <b>{p.what}</b>
      <i>
        <s style={{ width: `${(100 * p.year) / p.to}%` }} />
      </i>
      <span>{p.to > 1 ? `Year ${p.year} of ${p.to}` : 'A moment'}</span>
    </div>
  );
}

const HINT = {
  sandbox: [
    'Press Play and watch, or pick a speed',
    'Touch any land to read about it',
    'Drag the timeline at the bottom to see the past. Scroll over it, or pinch, to zoom in',
    'Pick a small realm and read its stars. If it is doomed, open Powers and prove them wrong',
  ],
  pantheon: [
    'Your faith is the golden one',
    'Open Powers and pick Turn hearts, then press the map where your colour appears as stripes',
    'When people pray to you, a gold marker shows where. Answering pays',
  ],
  gods: [
    'There are no gods yet. Press Play and watch the panel headed The gods, to see what people have begun to pray to',
    'Become a god in any year. What you were before decides what you can be god of',
    'Other gods can be robbed. A god with nothing left is gone, and its people may never notice who answers them',
  ],
  oracle: [
    'Pick the prophecies you want to speak',
    'Then open Powers and bend history until they come true',
    'The bar under each prophecy shows its real odds, year by year',
  ],
};
function Hints() {
  const e = useEngine();
  useSettings();
  const m = e.save?.mode ?? 'sandbox';
  const key = `elsewhen-hint-${m}`;
  const [off, setOff] = useState<Record<string, boolean>>({});
  let old = false;
  try {
    old = !!localStorage.getItem(key);
  } catch {
    /* private window */
  }
  if (!on('hints') || off[m] || old || !e.f || e.progress || e.save?.trial || e.f.pan?.phase === 'choose') {
    return null;
  }
  return (
    <div className="hints" role="note">
      <ul>
        {HINT[m].map(x => (
          <li key={x}>{x}.</li>
        ))}
      </ul>
      <button
        onClick={() => {
          try {
            localStorage.setItem(key, '1');
          } catch {
            /* private window */
          }
          setOff({ ...off, [m]: true });
        }}
      >
        Got it
      </button>
    </div>
  );
}
function Notes() {
  const e = useEngine();
  return (
    <div className="notes" aria-live="polite">
      {e.notes.map(n => (
        <div key={n.id} className={`note ${n.tone}`} onClick={() => E.go(n.c)}>
          {n.tone === 'event' && <time>{n.y}</time>}
          <span>
            <Rich s={n.s} />
          </span>
        </div>
      ))}
    </div>
  );
}
