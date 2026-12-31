// What moves behind the first page: short recordings of worlds, made with scripts/clips.mjs. Nothing is worked out while
// they play, so even a slow machine has its hands free for the world that is about to begin.
import { useEffect, useRef, useState } from 'react';
import { CLIPS } from './clips';
import { still, useSettings } from './settings';

/** Seconds in which one recording fades into the next. Both of them play meanwhile. title.css fades for as long. */
const MELT = 2;
/** The next recording is fetched this many seconds before it is needed. */
const AHEAD = 6;

const file = (name: string, end: string) => `${import.meta.env.BASE_URL}clips/${name}${end}`;
/** A phone held upright gets a cut of its own, which is also much smaller. */
const tall = () => matchMedia('(max-aspect-ratio: 4/5)').matches;
/** Whoever pays for every megabyte gets the picture alone. */
const thrifty = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** The recordings that show this kind of world, or the usual ones where there is none. */
const showing = (kind: string) => {
  const own = CLIPS.filter(c => c.kind === kind);
  return (own.length ? own : CLIPS.filter(c => !c.kind)).map(c => c.name);
};

/** One recording. It waits, loaded, until it is its turn, then fades in over whatever is there. */
function Clip(p: {
  name: string;
  tail: string;
  /** It is its turn. */ on: boolean;
  /** It will soon be over: time to fetch the next one. */ near: () => void;
  /** It has begun to end: time to show the next one. */ over: () => void;
  /** It covers everything under it. */ covers: () => void;
}) {
  const film = useRef<HTMLVideoElement>(null);
  const [runs, setRuns] = useState(false);
  const { on } = p;
  useEffect(() => {
    // A browser may refuse to play, to save power for one. The still stays, which is fine.
    if (on) film.current?.play().catch(() => undefined);
  }, [on]);
  return (
    <video
      ref={film}
      className={runs ? 'runs' : ''}
      muted
      playsInline
      preload="auto"
      onPlaying={() => setRuns(true)}
      onTransitionEnd={p.covers}
      onTimeUpdate={e => {
        const left = e.currentTarget.duration - e.currentTarget.currentTime;
        if (left < AHEAD) p.near();
        if (left < MELT) p.over();
      }}
      onEnded={p.over}
    >
      {!p.tail && <source src={file(p.name, '.webm')} type='video/webm; codecs="av01.0.12M.10"' />}
      <source src={file(p.name, `${p.tail}.mp4`)} type="video/mp4" />
    </video>
  );
}

/** The recordings on the page: from the oldest one still seen to the last one fetched. `on` counts those whose turn has come. */
interface Row {
  reel: string[];
  clips: { id: number; name: string }[];
  on: number;
}
const after = (r: Row): Row['clips'][number] => {
  const last = r.clips[r.clips.length - 1];
  return { id: last.id + 1, name: r.reel[(r.reel.indexOf(last.name) + 1) % r.reel.length] };
};
const isLast = (r: Row, id: number) => r.clips[r.clips.length - 1].id === id;
/** Fetches the one that comes after `id`. */
const fetched = (r: Row, id: number): Row => (isLast(r, id) ? { ...r, clips: [...r.clips, after(r)] } : r);
/** Lets the one that comes after `id` begin. */
const passed = (r: Row, id: number): Row => {
  const next = fetched(r, id);
  const place = next.clips.findIndex(c => c.id === id);
  return next.on > place + 1 ? r : { ...next, on: place + 2 };
};
/** Takes away what lies hidden under `id`. */
const covered = (r: Row, id: number): Row => {
  const place = r.clips.findIndex(c => c.id === id);
  return place > 0 ? { ...r, clips: r.clips.slice(place), on: r.on - place } : r;
};
/** Another kind of world was chosen: one of its recordings begins now, over the one that plays. */
const turned = (r: Row, reel: string[]): Row => {
  if (reel.join() === r.reel.join()) return r;
  const seen = r.clips.slice(0, r.on);
  // Counted on from the last one fetched, so that no two ever have the same number.
  const id = r.clips[r.clips.length - 1].id + 1;
  return { reel, clips: [...seen, { id, name: reel[0] }], on: seen.length + 1 };
};
export function Backdrop({ kind }: { kind: string }) {
  useSettings();
  const [tail] = useState(() => (tall() ? '-tall' : ''));
  const [row, setRow] = useState<Row>(() => {
    const reel = showing(kind);
    return { reel, clips: [{ id: 0, name: reel[Math.floor(Math.random() * reel.length)] }], on: 1 };
  });
  useEffect(() => setRow(r => turned(r, showing(kind))), [kind]);
  const quiet = still() || thrifty();
  const under = quiet ? row.clips[row.on - 1] : row.clips[0];
  return (
    <div className="backdrop" aria-hidden="true">
      <img src={file(under.name, `${tail}.jpg`)} alt="" />
      {!quiet &&
        row.clips.map(({ id, name }, place) => (
          <Clip
            key={id}
            name={name}
            tail={tail}
            on={place < row.on}
            near={() => setRow(r => fetched(r, id))}
            over={() => setRow(r => passed(r, id))}
            covers={() => setRow(r => covered(r, id))}
          />
        ))}
    </div>
  );
}
