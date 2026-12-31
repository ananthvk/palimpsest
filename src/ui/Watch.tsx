// What is on the screen while one only watches: the year, what happens, and the way out.
import { SAY } from '../words/screen';
import { E, useEngine } from './engine';
import { openEvent } from './Event';
import { plain } from './timeline/marks';
import { lookCloser, scene, startWatching, stopWatching, watching } from './watching';
import './css/watch.css';

export function WatchKey() {
  return (
    <button className="tabbtn" title="Sit back. The map goes where the story is" onClick={startWatching}>
      Watch
    </button>
  );
}
export function Watch() {
  const e = useEngine();
  if (!watching()) return null;
  const s = scene.now;
  return (
    <div className="watch">
      <p className="watchyear">
        Year {s?.y ?? e.f?.year}
        <span>{e.f?.era}</span>
      </p>
      {s && (
        <p className="scene" key={`${s.y}${s.c}${s.s}`} aria-live="polite">
          {plain(s.s).replace(/\.?$/, '.')}
        </p>
      )}
      <div className="watchkeys">
        <button onClick={() => E.toggle()}>{e.speed ? SAY.pause : 'Go on'}</button>
        {s && <button onClick={() => lookCloser(openEvent)}>Look closer</button>}
        <button onClick={stopWatching}>Stop watching</button>
      </div>
    </div>
  );
}
