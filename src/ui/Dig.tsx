// The ground under a town, cut open. The newest layer is on top. Pressing one tells what it is and what lies in it.
import { useState, type ReactNode } from 'react';
import type { FindKind, Layer } from '../game/dig';
import { clamp } from '../sim/dmath';
import { hash01 } from '../sim/rng';
import { useAnswer } from './extra';
import { Rich } from './Inspector';
import { E } from './engine';
import { yearIn } from './text';
import './css/dig.css';

const WIDE = 344;
const SKY = 58;
const TALL = 560;
const THIN = 24;
/** What each material turns into after some centuries in the ground: its colour, and the pattern that is left of it. */
const EARTH: Record<string, [ground: string, mark: string, pattern: string]> = {
  '': ['#8d7c5c', '#7b6b4e', 'dots'],
  hide: ['#7c6547', '#6a5539', 'dots'],
  reed: ['#a08f5a', '#8a7946', 'reeds'],
  mud: ['#a9855a', '#94714a', 'bricks'],
  wood: ['#7a5b3d', '#62472e', 'posts'],
  stone: ['#8f8e86', '#75746d', 'rubble'],
  marble: ['#c3c0b6', '#a5a298', 'rubble'],
  brick: ['#a65a41', '#88452f', 'bricks'],
  coral: ['#c4937e', '#a87764', 'rubble'],
  concrete: ['#a3a49f', '#8a8b87', 'dots'],
  glass: ['#7f979c', '#a9c1c5', 'shards'],
  crystal: ['#77819f', '#a4b0d0', 'shards'],
  living: ['#5f6b41', '#49532f', 'reeds'],
};
const MARKS: Record<string, (c: string) => ReactNode> = {
  dots: c => <path d="M4 5h2M13 11h3M8 17h1M18 3h1" stroke={c} strokeWidth="2" strokeLinecap="round" />,
  bricks: c => <path d="M0 1h22M0 12h22M5 1v11M16 12v11" stroke={c} strokeWidth="1.6" />,
  posts: c => <path d="M5 0v14M16 6v16" stroke={c} strokeWidth="3.4" strokeLinecap="round" />,
  rubble: c => <path d="M2 4l7-2 3 5-6 4zM13 14l6-3 2 6-6 3zM3 16l5-1 2 4-5 2z" fill={c} />,
  reeds: c => <path d="M0 4c6-3 10 3 22 0M0 14c8 3 12-3 22 0" stroke={c} strokeWidth="1.4" fill="none" />,
  shards: c => <path d="M3 3l5 1-4 5zM13 9l6-2-1 7zM5 15l5-1-1 6z" fill={c} />,
};
/** One small drawing for each kind of find, about 16 points across, standing on 0,0. */
const DRAWN: Record<FindKind, ReactNode> = {
  ash: <path d="M-7 0q3-6 7-3 5-5 7 3z" fill="#2a2320" />,
  bones: (
    <g stroke="#f0e9d4" strokeWidth="2" strokeLinecap="round" fill="#f0e9d4">
      <path d="M-7-2L4-5M-5-6L6-1" />
      <circle cx="0" cy="-9" r="3" stroke="none" />
    </g>
  ),
  tool: (
    <g strokeLinecap="round">
      <path d="M-5 0L4-10" stroke="#4a3323" strokeWidth="2.4" />
      <path d="M0-12l8 5-3 3-7-5z" fill="#dfe5e3" />
    </g>
  ),
  altar: <path d="M-7 0v-3h2v-5h-2v-3H7v3H5v5h2v3z" fill="#e7dcb8" />,
  walls: <path d="M-9 0v-7h4v3h3v-6h4v5h3v-3h4v8z" fill="#dcd6c8" stroke="#6a655b" strokeWidth=".8" />,
  work: (
    <path
      d="M-9 0v-3h2v-9h3v9h2.500v-6h3v6H4v-10h3V-3h2v3z"
      fill="#f3ecda"
      stroke="#6a655b"
      strokeWidth=".8"
    />
  ),
  treasure: (
    <path d="M0-14l3 5 5 1-4 4 1 5-5-2-5 2 1-5-4-4 5-1z" fill="#f2c230" stroke="#7a5a08" strokeWidth=".8" />
  ),
  grave: <path d="M-5 0v-9a5 5 0 0110 0v9z" fill="#cfd4cf" stroke="#5d625d" strokeWidth=".8" />,
};
const round = (n: number) => Math.round(n * 10) / 10;
/** The lower edge of a layer. No floor stays level for a thousand years. */
function edge(y: number, k: number, back = false): string {
  const pts = Array.from({ length: 9 }, (_, i) => [(WIDE * i) / 8, round(y + (hash01(k, i, 7) - 0.5) * 7)]);
  if (back) pts.reverse();
  return pts.map(p => `L${p[0]} ${p[1]}`).join('');
}
const title = (l: Layer) => (l.stuff ? `Houses of ${l.of}` : 'Earth, and nobody');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function Dig({ id }: { id: number }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="dig" onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>What lies under it</summary>
      {open && <Cut id={id} />}
    </details>
  );
}
function Cut({ id }: { id: number }) {
  const list = useAnswer<Layer[]>('dig', id, 25);
  const [pick, setPick] = useState(0);
  if (!list?.length) return null;
  // Drawn by the root of its thickness, or one long peace would push everything else out of sight.
  const depth = (l: Layer) => Math.sqrt(l.thick);
  const all = list.reduce((n, l) => n + depth(l), 0);
  const scale = Math.min(22, TALL / all);
  const tops: number[] = [];
  let y = SKY;
  for (const l of list) {
    tops.push(y);
    y += Math.max(THIN, depth(l) * scale);
  }
  const bottom = y;
  const at = Math.min(pick, list.length - 1);
  const alive = !!list[0].stuff;
  return (
    <>
      <svg viewBox={`0 0 ${WIDE} ${bottom + 26}`} role="group" aria-label="The layers under the town">
        <defs>
          {Object.entries(EARTH).map(([k, [, mark, pattern]]) => (
            <pattern key={k} id={`dig-${k || 'earth'}`} width="22" height="22" patternUnits="userSpaceOnUse">
              {MARKS[pattern](mark)}
            </pattern>
          ))}
        </defs>
        <rect width={WIDE} height={SKY + 12} fill="#cfe0e4" />
        <Above alive={alive} />
        <rect y={bottom - 6} width={WIDE} height="32" fill="#5b4a37" />
        {list.map((l, k) => {
          const y1 = k + 1 < list.length ? tops[k + 1] : bottom;
          const d = `M0 ${tops[k]}${edge(tops[k], k)}${edge(y1, k + 1, true)}Z`;
          return (
            <g
              key={`${l.city}-${l.from}-${l.stuff}`}
              className={k === at ? 'layer on' : 'layer'}
              role="button"
              tabIndex={0}
              aria-pressed={k === at}
              aria-label={`${title(l)}, ${l.from} to ${l.to}`}
              onClick={() => setPick(k)}
              onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setPick(k))}
            >
              <path d={d} fill={(EARTH[l.stuff] ?? EARTH.stone)[0]} />
              <path d={d} fill={`url(#dig-${l.stuff || 'earth'})`} opacity=".7" />
              {l.burnt > 0 && (
                <path
                  d={`M0 ${tops[k]}${edge(tops[k] + 2, k)}`}
                  stroke="#241c19"
                  strokeWidth={3 + 7 * l.burnt}
                  fill="none"
                />
              )}
              <Finds l={l} y={y1 - 6} tall={y1 - tops[k]} seed={k} />
              <path className="ring" d={d} fill="none" />
              <text x="8" y={tops[k] + 17}>
                {l.from}
              </text>
            </g>
          );
        })}
      </svg>
      <About l={list[at]} now={at === 0} />
    </>
  );
}
function Above({ alive }: { alive: boolean }) {
  if (!alive) {
    return (
      <path
        d={`M60 ${SKY}q4-14 8 0m30 0q3-10 7 0m90 0q5-18 9 0m60 0q3-9 6 0`}
        stroke="#5d7a45"
        strokeWidth="2.4"
        fill="none"
      />
    );
  }
  return (
    <g fill="#48626a">
      {Array.from({ length: 13 }, (_, i) => {
        const x = 14 + i * 25;
        const h = 9 + hash01(i, 3, 5) * 17;
        return (
          <path key={i} d={`M${x} ${SKY + 3}v${-h}l9-7 9 7v${h}z`} opacity={0.65 + 0.35 * hash01(i, 9, 2)} />
        );
      })}
    </g>
  );
}
function Finds({ l, y, tall, seed }: { l: Layer; y: number; tall: number; seed: number }) {
  // A thin layer cannot hold a drawing for everything. The words below the picture have the whole list.
  const shown = l.finds.slice(0, tall < 40 ? 6 : 14);
  return shown.map((f, i) => {
    const x = 62 + ((((i * 7) % 15) / 15) * 0.94 + hash01(seed, i, 3) * 0.05) * (WIDE - 76);
    // What was lost later lies higher.
    const up = clamp((f.y - l.from) / Math.max(1, l.to - l.from)) * Math.max(0, tall - 26);
    return (
      <g key={`${f.kind}${f.y}${i}`} transform={`translate(${round(x)} ${round(y - up)})`}>
        <title>{`${f.y}: ${f.says.replace(/\[\[\w\d+\|([^\]]+)\]\]/g, '$1')}`}</title>
        {DRAWN[f.kind]}
      </g>
    );
  });
}
function About({ l, now }: { l: Layer; now: boolean }) {
  if (!l.stuff) {
    return (
      <p aria-live="polite">
        <b>
          {l.from} to {l.to}.
        </b>{' '}
        Earth that the wind brought, on top of what was <Rich s={l.name} />. Nobody lived here for{' '}
        {l.to - l.from} years.
      </p>
    );
  }
  return (
    <div aria-live="polite">
      <p>
        <b>
          {l.from} to {l.to}.
        </b>{' '}
        {title(l)}, when the town was called {l.name}.
        {l.under.length > 0 && (
          <>
            {' '}
            It belonged to <Rich s={l.under.join(', ').replace(/, ([^,]*)$/, ' and $1')} />.
          </>
        )}
        {l.burnt > 0 && ` The black line on top is from ${l.to}, ${l.how}.`}
        {now && ' People are walking on it.'}
      </p>
      {l.finds.length > 0 && (
        <ol className="ev told">
          {l.finds.map((f, i) => (
            <li key={i}>
              <span className="when">{yearIn(f.y)}</span>
              <span>
                <Rich s={cap(f.says)} />.
              </span>
            </li>
          ))}
        </ol>
      )}
      <button
        onClick={() => {
          E.plan = l.city;
          E.planYear = Math.floor((l.from + l.to) / 2);
          E.bump();
        }}
      >
        Walk through it in {Math.floor((l.from + l.to) / 2)}
      </button>
    </div>
  );
}
