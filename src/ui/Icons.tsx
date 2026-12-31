// The button beside the maps that says which icons the open map shows. Each map has its own choice, see map/signs.ts.
import { useEffect, useState } from 'react';
import { SAY } from '../words/screen';
import { useEngine } from './engine';
import { altered, asItWas, hidden, hideAll, offered, tick, ticked } from './map/signs';
import { on, useSettings } from './settings';
import './css/icons.css';

function Choices() {
  const { mode } = useEngine();
  useSettings();
  const none = hidden(mode);
  return (
    <>
      <label className="all">
        <input type="checkbox" checked={!none} onChange={x => hideAll(mode, !x.target.checked)} />
        <b>{SAY.showIcons}</b>
      </label>
      <ul>
        {offered(mode).map(s => {
          const off = !!s.needs && !on(s.needs);
          return (
            <li key={s.key}>
              <label title={off ? 'Turned off for all maps in the settings' : s.note}>
                <input
                  type="checkbox"
                  disabled={off || (none && !s.word)}
                  checked={!off && ticked(mode, s.key)}
                  onChange={x => tick(mode, s.key, x.target.checked)}
                />
                {s.name}
              </label>
            </li>
          );
        })}
      </ul>
      <button disabled={!altered(mode)} onClick={() => asItWas(mode)}>
        Back to the usual ones
      </button>
    </>
  );
}
export function Icons() {
  const [open, setOpen] = useState(false);
  // A press on the map itself leaves the list open, so that its effect can be looked at.
  useEffect(() => {
    if (!open) return;
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      ev.stopPropagation();
      setOpen(false);
    };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, [open]);
  return (
    <section className="icons">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {SAY.icons}
      </button>
      {open && (
        <fieldset aria-label={SAY.icons}>
          <Choices />
        </fieldset>
      )}
    </section>
  );
}
