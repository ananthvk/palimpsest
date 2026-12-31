// The settings panel. Everything here is kept in this browser and never touches a world. The map stays in sight beside it,
// so each change can be seen as it is made.
import { SAY } from '../words/screen';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { E, useEngine } from './engine';
import { USUAL } from './pace';
import {
  SWITCHES,
  on,
  putBack,
  recall,
  remember,
  setLook,
  setSwitch,
  useSettings,
  type Look,
  type Motion,
  type Switch,
  type SwitchLine,
} from './settings';
import { sound } from './sound';
import './css/settings.css';

let open = false;
const watchers = new Set<() => void>();
/** Opens or closes the panel, from any button on any page. */
export function showSettings(v: boolean) {
  open = v;
  for (const f of watchers) f();
}
const useOpen = () =>
  useSyncExternalStore(
    f => {
      watchers.add(f);
      return () => {
        watchers.delete(f);
      };
    },
    () => open,
  );

export const SettingsIcon = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" d="M2 5h8M15 5h3M2 10h2M9 10h9M2 15h10M17 15h1" />
    <circle cx="12.500" cy="5" r="2.300" />
    <circle cx="6.500" cy="10" r="2.300" />
    <circle cx="14.500" cy="15" r="2.300" />
  </svg>
);

const LOOKS: { v: Look; n: string; note: string }[] = [
  { v: 'simple', n: 'Simple', note: 'Little that moves. Kind to old phones and batteries' },
  { v: 'normal', n: 'Normal', note: 'Gentle movement' },
  { v: 'rich', n: 'Rich', note: 'Everything there is' },
];
const MOTIONS: { v: Motion; n: string; note: string }[] = [
  { v: 'device', n: 'As my device asks', note: 'Follows the reduced motion setting of your device' },
  { v: 'always', n: SAY.holdStill, note: 'Nothing sways, glides or marches. Time still runs' },
  { v: 'never', n: 'Move', note: 'Things move, whatever the device asks' },
];
const SIZES: { v: number; n: string }[] = [
  { v: 0.9, n: 'Small' },
  { v: 1, n: 'Normal' },
  { v: 1.15, n: SAY.large },
  { v: 1.3, n: 'Largest' },
];
/** A row of buttons of which one is chosen, with a line that explains the chosen one. */
function Pick<T extends string | number>({
  name,
  all,
  value,
  set,
}: {
  name: string;
  all: { v: T; n: string; note?: string }[];
  value: T;
  set: (v: T) => void;
}) {
  const note = all.find(x => x.v === value)?.note;
  return (
    <section>
      <h3>{name}</h3>
      <div className="rowbtn" role="group" aria-label={name}>
        {all.map(x => (
          <button key={x.v} aria-pressed={x.v === value} onClick={() => set(x.v)}>
            {x.n}
          </button>
        ))}
      </div>
      {note && <p className="soft">{note}.</p>}
    </section>
  );
}
const DRAWN: { v: 'card' | 'plain'; n: string; note: string }[] = [
  {
    v: 'card',
    n: 'Graphics card',
    note: 'Sharp at any distance. If your browser refuses it, the other way takes over',
  },
  { v: 'plain', n: 'Without it', note: 'A painted map. Softer up close, but it works anywhere' },
];
function DrawnBy() {
  return (
    <Pick
      name="The map is drawn by"
      all={DRAWN}
      value={recall('plainMap', false) ? 'plain' : 'card'}
      set={v => remember('plainMap', v === 'plain')}
    />
  );
}
/** The switches under their headings, in the order the headings first appear. */
function groups(): [string, SwitchLine[]][] {
  const out = new Map<string, SwitchLine[]>();
  for (const s of SWITCHES as readonly SwitchLine[]) {
    const g = s.group ?? SAY.onTheMap;
    out.set(g, [...(out.get(g) ?? []), s]);
  }
  return [...out];
}
/** Tips that were waved away come back when the switch is turned on by hand. */
function tipsAgain() {
  try {
    for (const m of ['sandbox', 'pantheon', 'oracle']) localStorage.removeItem(`elsewhen-hint-${m}`);
  } catch {
    /* private window */
  }
}
function Switches() {
  return groups().map(([g, lines]) => (
    <section key={g}>
      <h3>{g}</h3>
      {lines.map(s => (
        <label key={s.key} className="switch">
          <input
            type="checkbox"
            checked={on(s.key as Switch)}
            onChange={x => {
              if (s.key === 'hints' && x.target.checked) tipsAgain();
              setSwitch(s.key as Switch, x.target.checked);
            }}
          />
          <b>{s.name}</b>
          <span>{s.note}</span>
        </label>
      ))}
    </section>
  ));
}
function Sounds() {
  const loud = recall('volume', 1);
  return (
    <section>
      <h3>{SAY.sound}</h3>
      <label className="switch">
        <input type="checkbox" checked={sound.on} onChange={() => sound.toggle()} />
        <b>Music</b>
        <span>Made on the spot from this world</span>
      </label>
      <label className="volume">
        Volume
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={loud}
          aria-valuetext={`${Math.round(loud * 100)} percent`}
          onChange={x => remember('volume', +x.target.value)}
        />
        <output>{Math.round(loud * 100)}%</output>
      </label>
    </section>
  );
}
function Reset() {
  const [undo, setUndo] = useState<null | (() => void)>(null);
  if (undo) {
    return (
      <p className="callout" role="status">
        Everything is as it was on your first visit.{' '}
        <button
          onClick={() => {
            undo();
            setUndo(null);
          }}
        >
          Undo
        </button>
      </p>
    );
  }
  const reset = () => {
    const back = putBack();
    const played = sound.on;
    if (played) sound.toggle();
    E.pace(USUAL);
    setUndo(() => () => {
      back();
      if (played && !sound.on) sound.toggle();
      E.pace(recall('speed', USUAL));
    });
  };
  return <button onClick={reset}>{SAY.putBack}</button>;
}
function Panel() {
  useEngine();
  const kept = useSettings();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []);
  const close = () => showSettings(false);
  return (
    <div className="veil clear" onClick={close}>
      <div
        className="menu settings"
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-label={SAY.settings}
        onClick={x => x.stopPropagation()}
        onKeyDown={x => {
          if (x.key !== 'Escape') return;
          x.stopPropagation();
          close();
        }}
      >
        <header>
          <h2>{SAY.settings}</h2>
          <button onClick={close}>{SAY.close}</button>
        </header>
        <Pick name="Graphics" all={LOOKS} value={kept.look} set={setLook} />
        <Switches />
        <DrawnBy />
        <Pick
          name="Movement"
          all={MOTIONS}
          value={recall<Motion>('motion', 'device')}
          set={v => remember('motion', v)}
        />
        <Pick name="Text in panels" all={SIZES} value={recall('text', 1)} set={v => remember('text', v)} />
        <Sounds />
        <footer>
          <Reset />
          <p className="soft">Kept in this browser. Your worlds are not changed by anything here.</p>
        </footer>
      </div>
    </div>
  );
}
export const SettingsPanel = () => (useOpen() ? <Panel /> : null);
