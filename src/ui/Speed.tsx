// How fast time runs: a slider that covers everything from a year in ten seconds to a thousand in one, and a box for an exact number.
import { SAY } from '../words/screen';
import { useEffect, useRef, useState } from 'react';
import { useEngine, E } from './engine';
import { CHOICES, NOTCH, USUAL, fromSlider, readSpeed, speedWords, toSlider } from './pace';
import { showSettings } from './Settings';
import './css/speed.css';

/** The speed now, or the one Play will start at. */
const current = () => E.speed || E.wish;

function Box({ off }: { off: boolean }) {
  const s = current();
  const [typed, setTyped] = useState<string | null>(null);
  const done = () => {
    const v = typed === null ? null : readSpeed(typed);
    if (v !== null) E.pace(v);
    setTyped(null);
  };
  return (
    <span className="speedbox">
      <input
        aria-label="Years a second"
        title="Years a second. Type any number, such as 0.5"
        inputMode="decimal"
        disabled={off}
        value={typed ?? String(s)}
        onFocus={ev => ev.target.select()}
        onChange={ev => setTyped(ev.target.value)}
        onBlur={done}
        onKeyDown={ev => {
          if (ev.key === 'Enter') ev.currentTarget.blur();
          else if (ev.key === 'Escape') setTyped(null);
        }}
      />
      <select
        aria-label="Common speeds"
        disabled={off}
        value={CHOICES.includes(s) ? s : ''}
        onChange={ev => {
          E.pace(+ev.target.value);
          ev.target.blur();
        }}
      >
        <option value="" disabled hidden />
        {CHOICES.map(c => (
          <option key={c} value={c}>
            {c}, {speedWords(c)}
            {c === USUAL ? ' (the usual)' : ''}
          </option>
        ))}
      </select>
    </span>
  );
}
function Dials({ off }: { off: boolean }) {
  const s = current();
  return (
    <>
      <label className="speedslide">
        <input
          type="range"
          aria-label="Speed"
          aria-valuetext={speedWords(s)}
          min={0}
          max={1}
          step={NOTCH}
          disabled={off}
          value={toSlider(s)}
          onChange={ev => E.pace(fromSlider(+ev.target.value))}
        />
        <span>{speedWords(s)}</span>
      </label>
      <Box off={off} />
    </>
  );
}
/** In the row where there is room. Elsewhere behind one press. The styles choose which is seen. */
export function Speed({ off }: { off: boolean }) {
  useEngine();
  const [open, setOpen] = useState(false);
  const pop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (ev: PointerEvent) => {
      if (!pop.current?.contains(ev.target as Node)) setOpen(false);
    };
    addEventListener('pointerdown', away);
    return () => removeEventListener('pointerdown', away);
  }, [open]);
  return (
    <>
      <div className="speed inrow">
        <Dials off={off} />
      </div>
      <div className="speed folded" ref={pop}>
        <button aria-expanded={open} disabled={off} onClick={() => setOpen(!open)}>
          Speed
        </button>
        {open && (
          <div
            className="speedpop"
            role="group"
            aria-label="Speed"
            onKeyDown={ev => {
              if (ev.key !== 'Escape') return;
              ev.stopPropagation();
              setOpen(false);
            }}
          >
            <Dials off={off} />
            <button
              onClick={() => {
                setOpen(false);
                showSettings(true);
              }}
            >
              {SAY.allSettings}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
