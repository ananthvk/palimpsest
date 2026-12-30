// The menu, and the settings kept in this browser.
import { useEffect, useRef, useState } from 'react';
import { E, encode, makeSave, store, useEngine } from './engine';
import { saveBook } from './book';
import { SWITCHES, on, remember, setLook, setSwitch, useSettings } from './settings';
import { sound } from './sound';
import { savePicture, saveFilm } from './export';

/** How the game looks, and what may move. Everything can be switched off. */
export function Settings() {
  const k = useSettings();
  return (
    <details
      className="settings"
      open={!!k.shown}
      onToggle={x => {
        const o = (x.target as HTMLDetailsElement).open;
        if (o !== !!k.shown) remember('shown', o);
      }}
    >
      <summary>Graphics and movement</summary>
      <div className="rowbtn" role="group" aria-label="Graphics">
        {(['simple', 'normal', 'rich'] as const).map(l => (
          <button key={l} aria-pressed={k.look === l} onClick={() => setLook(l)}>
            {l === 'simple' ? 'Simple' : l === 'normal' ? 'Normal' : 'Rich'}
          </button>
        ))}
      </div>
      {SWITCHES.map(s => (
        <label key={s.key} className="check" title={s.note}>
          <input type="checkbox" checked={on(s.key)} onChange={x => setSwitch(s.key, x.target.checked)} />
          {s.name}
        </label>
      ))}
    </details>
  );
}
export function Menu({ close }: { close: () => void }) {
  const e = useEngine();
  const [msg, setMsg] = useState('');
  const [name, setName] = useState(`World ${e.save?.cfg.seed ?? ''}`);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    E.run(0);
  }, []);
  const g = !!e.f?.game;
  return (
    <div className="veil" onClick={close}>
      <div
        className="menu"
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-label="Menu"
        onClick={x => x.stopPropagation()}
      >
        <h2>World {e.save?.cfg.seed}</h2>
        {!g && (
          <>
            <label>
              Save as
              <span className="seed">
                <input value={name} maxLength={40} onChange={x => setName(x.target.value)} />
                <button
                  onClick={async () => {
                    const s = await E.getSave();
                    setMsg(
                      store.put({ ...s, name, when: Date.now() })
                        ? 'Saved in this browser.'
                        : 'This browser would not store the save. Copy the link instead.',
                    );
                  }}
                >
                  Save
                </button>
              </span>
            </label>
          </>
        )}
        <button
          onClick={async () => {
            const s = await E.getSave();
            const u = `${location.origin}${location.pathname}#${encode(s)}`;
            try {
              await navigator.clipboard.writeText(u);
              setMsg('Link copied. Anyone who opens it gets this same history.');
            } catch {
              setMsg(u);
            }
          }}
        >
          {g ? 'Copy a link to this challenge' : 'Copy a link to this history'}
        </button>
        <div className="rowbtn">
          <button
            onClick={() => {
              close();
              setTimeout(savePicture, 300);
            }}
          >
            Save the map as a picture
          </button>
          <button
            onClick={() => {
              close();
              setTimeout(saveFilm, 300);
            }}
          >
            Save a time-lapse film
          </button>
          <button
            onClick={() => {
              close();
              setTimeout(() => void saveBook(), 200);
            }}
          >
            Save the history as a book
          </button>
        </div>
        <p className="hint">
          The picture and the film use the map layer you have open. Try the film in Night.
        </p>
        <label className="check">
          <input type="checkbox" checked={sound.on} onChange={() => sound.toggle()} />
          Play music made from this world
        </label>
        <Settings />
        <p className="keys">
          Space plays and pauses. Keys 1 to 9, and 0 for night, change the map layer. Escape puts a power
          down.
        </p>
        {msg && (
          <p role="status" className="callout">
            {msg}
          </p>
        )}
        <div className="rowbtn">
          <button className="strong" onClick={close}>
            Back to the world
          </button>
          <button
            onClick={() => {
              history.replaceState(null, '', location.pathname);
              E.start(makeSave(Math.floor(Math.random() * 1e9), 'continents', 0, 'sandbox'), 'title');
              close();
            }}
          >
            Leave for the title page
          </button>
        </div>
      </div>
    </div>
  );
}
