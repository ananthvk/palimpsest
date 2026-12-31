// What moves behind the first page: short recordings of worlds, made with scripts/clips.mjs. Nothing is worked out while
// they play, so even a slow machine has its hands free for the world that is about to begin.
import { useEffect, useState } from 'react';
import { CLIPS } from './clips';
import { still, useSettings } from './settings';

const file = (name: string, end: string) => `${import.meta.env.BASE_URL}clips/${name}${end}`;
/** A phone held upright gets a cut of its own, which is also much smaller. */
const tall = () => matchMedia('(max-aspect-ratio: 4/5)').matches;
/** Whoever pays for every megabyte gets the picture alone. */
const thrifty = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** The recordings that show this kind of world, or the usual ones where there is none. */
const showing = (kind: string) => {
  const own = CLIPS.filter(c => c.kind === kind);
  return own.length ? own : CLIPS.filter(c => !c.kind);
};
export function Backdrop({ kind }: { kind: string }) {
  useSettings();
  const reel = showing(kind);
  const [at, setAt] = useState(() => Math.floor(Math.random() * reel.length));
  const [tail] = useState(() => (tall() ? '-tall' : ''));
  const clip = reel[at % reel.length].name;
  const [runs, setRuns] = useState<string | null>(null);
  useEffect(() => setRuns(null), [clip]);
  const quiet = still() || thrifty();
  return (
    <div className="backdrop" aria-hidden="true">
      <img key={`p${clip}`} src={file(clip, `${tail}.jpg`)} alt="" />
      {!quiet && (
        <video
          key={clip}
          className={runs === clip ? 'runs' : ''}
          muted
          autoPlay
          playsInline
          loop={reel.length === 1}
          preload="auto"
          onPlaying={() => setRuns(clip)}
          onEnded={() => setAt(n => n + 1)}
        >
          {!tail && <source src={file(clip, '.webm')} type='video/webm; codecs="av01.0.12M.10"' />}
          <source src={file(clip, `${tail}.mp4`)} type="video/mp4" />
        </video>
      )}
    </div>
  );
}
