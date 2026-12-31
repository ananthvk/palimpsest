// The menu: saving, sharing and leaving. Settings have a panel of their own.
import { useEffect, useRef, useState } from 'react';
import { exportWorld, keep, rename } from './worlds';
import { E, encode, makeSave, useEngine } from './engine';
import { shelf } from '../shelf';
import { saveBible } from './bible';
import { saveBook } from './book';
import { showSettings } from './Settings';
import { sound } from './sound';
import { savePicture, saveFilm } from './export';

export function Menu({ close }: { close: () => void }) {
  const e = useEngine();
  const [msg, setMsg] = useState('');
  const [name, setName] = useState(e.world?.name ?? '');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    E.run(0);
  }, []);
  const g = !!e.f?.game;
  const toFile = async () => {
    setMsg('Writing the world down.');
    await keep();
    const w = (await shelf.worlds()).find(x => x.id === E.world?.id);
    if (w) await exportWorld(w);
    setMsg(w ? 'The file holds everything, your own deeds included.' : 'Let a year pass first.');
  };
  const leave = async () => {
    await keep();
    history.replaceState(null, '', location.pathname);
    E.start(makeSave(Math.floor(Math.random() * 1e9), 'continents', 0, 'sandbox'), 'title');
    close();
  };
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
        <h2>{e.world?.name || `World ${e.save?.cfg.seed}`}</h2>
        <label>
          Name
          <input
            value={name}
            maxLength={40}
            placeholder="Named after its greatest people"
            onChange={x => setName(x.target.value)}
            onBlur={() => E.world && name.trim() && void rename(E.world, name.trim())}
          />
        </label>
        <p className="hint">This world is kept in this browser as you play, and opens where you left it.</p>
        <button onClick={() => void toFile()}>Save the world to a file</button>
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
          <button
            onClick={() => {
              close();
              void saveBible();
            }}
          >
            Save a guide for writers
          </button>
        </div>
        <p className="hint">
          The picture and the film use the map layer you have open. Try the film in Night. The guide has peoples, names, realms, faiths and
          loose threads in plain text, to set a story here.
        </p>
        <label className="check">
          <input type="checkbox" checked={sound.on} onChange={() => sound.toggle()} />
          Play music made from this world
        </label>
        <button
          className="narrowonly"
          onClick={() => {
            close();
            E.replay();
          }}
        >
          Replay the history from the start
        </button>
        <button
          onClick={() => {
            close();
            showSettings(true);
          }}
        >
          Settings
        </button>
        <p className="keys">
          Space plays and pauses. Keys 1 to 9 and 0 change the map, and the comma and full stop step through
          all of them. Escape puts a power down.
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
          <button onClick={() => void leave()}>Leave for the title page</button>
        </div>
      </div>
    </div>
  );
}
