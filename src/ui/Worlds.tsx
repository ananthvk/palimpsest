// The shelf on the title page: every world kept in this browser, to open, send or throw away.
import { SAY } from '../words/screen';
import { useRef, useState } from 'react';
import type { Shelved } from '../shelf';
import { drop, exportWorld, importWorld, openWorld, rename, useWorlds } from './worlds';
import { millions } from './text';
import './css/worlds.css';

const WAYS = { gods: 'Gods', sandbox: SAY.sandbox, pantheon: SAY.pantheon, oracle: SAY.oracle };
const ago = (when: number) => {
  const minutes = Math.max(0, (Date.now() - when) / 60000);
  if (minutes < 2) return 'just now';
  if (minutes < 60) return `${Math.floor(minutes)} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? 'an hour ago' : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
};
/** The worlds already begun, if there are any. */
export function Worlds() {
  const all = useWorlds();
  const [open, setOpen] = useState('');
  if (!all.length) return null;
  return (
    <section className="worlds">
      <h2>Your worlds</h2>
      <ul>
        {all.map(w => (
          <World key={w.id} w={w} open={open === w.id} toggle={() => setOpen(open === w.id ? '' : w.id)} />
        ))}
      </ul>
    </section>
  );
}
/** Takes in a world that was saved to a file. */
export function BringIn() {
  const [say, setSay] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const bring = async (from: Blob | string) => setSay((await importWorld(from)) || 'It is on the shelf now.');
  return (
    <p className="more">
      <button onClick={() => file.current?.click()}>Bring in a world from a file</button>
      <input
        ref={file}
        type="file"
        accept=".elsewhen,.json,.txt,application/json"
        hidden
        onChange={x => {
          const f = x.target.files?.[0];
          x.target.value = '';
          if (f) void bring(f);
        }}
      />
      {say && <span role="status">{say}</span>}
    </p>
  );
}
function World({ w, open, toggle }: { w: Shelved; open: boolean; toggle: () => void }) {
  const [sure, setSure] = useState(false);
  const [name, setName] = useState(w.name);
  return (
    <li>
      <button className="one" onClick={() => void openWorld(w)}>
        {w.look ? <img src={w.look} alt="" width={104} height={62} /> : <span className="blank" />}
        <span>
          <b>{w.name}</b>
          <span>
            Year {w.year}
            {w.era ? `, ${w.era.replace(/^The /, 'the ')}` : ''}
          </span>
          <small>
            {WAYS[w.save.mode]}, {w.realms} {w.realms === 1 ? 'realm' : 'realms'}, {millions(w.people)}{' '}
            people. Left {ago(w.when)}
          </small>
        </span>
      </button>
      <button className="dots" aria-expanded={open} aria-label={`More about ${w.name}`} onClick={toggle}>
        More
      </button>
      {open && (
        <div className="acts">
          <label>
            Name
            <input
              value={name}
              maxLength={40}
              onChange={x => setName(x.target.value)}
              onBlur={() => name.trim() && name !== w.name && void rename(w, name.trim())}
            />
          </label>
          <button onClick={() => void exportWorld(w)}>Save to a file</button>
          <button className={sure ? 'bad' : ''} onClick={() => (sure ? void drop(w.id) : setSure(true))}>
            {sure ? 'Destroy it for good' : 'Delete'}
          </button>
        </div>
      )}
    </li>
  );
}
