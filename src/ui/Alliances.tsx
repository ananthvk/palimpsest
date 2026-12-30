// Who stands with whom, as a ring of realms. Green lines are friends, red ones enemies, gold a marriage.
import './css/court.css';
import { useMemo, useState } from 'react';
import type { WebD } from '../game/intrigue';
import { useAnswer } from './extra';
import { Pact } from './Court';
import { Rich } from './Inspector';
import { css } from '../render/paint';

type Tie = WebD['ties'][number];
const PACT_INK = ['#2b6f73', '#8a4f9e', '#c08a1e', '#3b66a0', '#a8573a', '#5d8a2f', '#94506a', '#50606e'];
const SHOW = [
  ['all', 'All'],
  ['friends', 'Friends'],
  ['enemies', 'Enemies'],
  ['kin', 'Marriages'],
] as const;
type Filter = (typeof SHOW)[number][0];
const friendly = (t: Tie) => !t.war && (t.ally || t.op > 0.2);
const hostile = (t: Tie) => !!t.war || t.op < -0.25;
const passes = (t: Tie, f: Filter) =>
  f === 'all' || (f === 'friends' ? friendly(t) : f === 'enemies' ? hostile(t) : t.kin);

/** Members of a pact sit side by side, and otherwise neighbours do, so that the lines stay short. */
function seats(d: WebD) {
  const cx = d.nodes.reduce((s, n) => s + n.x, 0) / d.nodes.length;
  const cy = d.nodes.reduce((s, n) => s + n.y, 0) / d.nodes.length;
  const angle = (n: { x: number; y: number }) => Math.atan2(n.y - cy, n.x - cx);
  const group = new Map<number, number>();
  for (const b of d.pacts) for (const m of b.members) if (!group.has(m)) group.set(m, b.id);
  const mean = new Map<number, number>();
  for (const b of d.pacts) {
    const own = d.nodes.filter(n => group.get(n.id) === b.id);
    if (own.length) {
      mean.set(
        b.id,
        angle({
          x: own.reduce((s, n) => s + n.x, 0) / own.length,
          y: own.reduce((s, n) => s + n.y, 0) / own.length,
        }),
      );
    }
  }
  const key = (n: WebD['nodes'][number]) => mean.get(group.get(n.id) ?? -1) ?? angle(n);
  return [...d.nodes].sort(
    (a, b) => key(a) - key(b) || (group.get(a.id) ?? 0) - (group.get(b.id) ?? 0) || angle(a) - angle(b),
  );
}
export function Alliances() {
  const small = innerWidth < 700;
  const d = useAnswer<WebD>('web', small ? 14 : 24, 1);
  const [sel, setSel] = useState(0);
  const [only, setOnly] = useState<Filter>('all');
  const ring = useMemo(() => (d ? seats(d) : []), [d]);
  if (!d) return <p>Asking around.</p>;
  // A phone draws a tighter ring, so that the names keep a size that can be read once it is scaled down.
  const S = small ? 400 : 760;
  const H = small ? 400 : 640;
  const R = small ? 106 : 228;
  // Names stick out past the ring. The margin grows with the longest one, so that none is cut off.
  const longest = Math.max(...ring.map(n => n.stem.length), 0);
  const letter = small ? 12 : 8;
  const reach = R + (small ? 46 : 50) + longest * letter;
  const pad = Math.max(small ? 40 : 44, Math.ceil(reach - Math.min(S, H) / 2));
  const top = Math.max(...ring.map(n => n.mil), 1);
  const at = new Map(
    ring.map((n, i) => {
      const a = (i / ring.length) * Math.PI * 2 - Math.PI / 2;
      return [n.id, { a, x: S / 2 + R * Math.cos(a), y: H / 2 + R * Math.sin(a) }];
    }),
  );
  const chosen = ring.find(n => n.id === sel);
  const mine = d.ties.filter(t => t.a === sel || t.b === sel);
  const near = new Set(mine.flatMap(t => [t.a, t.b]));
  const pacts = chosen
    ? d.pacts.filter(b => b.members.includes(sel) || b.foe.includes(`[[p${sel}|`))
    : d.pacts;
  const path = (t: Tie) => {
    const p = at.get(t.a)!;
    const q = at.get(t.b)!;
    const pull = 0.32;
    const c = (v: number, m: number) => m + (v - m) * pull;
    return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}Q${c((p.x + q.x) / 2, S / 2).toFixed(1)} ${c((p.y + q.y) / 2, H / 2).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  };
  return (
    <div className="web">
      <p>
        The {ring.length} strongest realms in year {d.year}. A larger mark is a larger army. An arc around the
        ring is a pact. Press a realm to see only its own friends and enemies.
      </p>
      <div className="rowbtn">
        {SHOW.map(([k, n]) => (
          <button key={k} aria-pressed={only === k} onClick={() => setOnly(k)}>
            {n}
          </button>
        ))}
      </div>
      <div className="webgrid">
        {/* Names stand outside the ring, so the drawing has a margin for the long ones. */}
        <svg viewBox={`${-pad} ${-pad} ${S + 2 * pad} ${H + 2 * pad}`} onClick={() => setSel(0)}>
          <title>Friends and enemies among realms</title>
          {d.pacts.map((b, k) => {
            const inside = ring.map((n, i) => (b.members.includes(n.id) ? i : -1)).filter(i => i >= 0);
            if (!inside.length) return null;
            const rr = R + 23 + (k % 3) * 7;
            const step = (Math.PI * 2) / ring.length;
            const dim = chosen && !b.members.includes(sel);
            return (
              <g key={b.id} opacity={dim ? 0.15 : 0.95} stroke={PACT_INK[k % PACT_INK.length]}>
                {inside.map(i => {
                  const a0 = i * step - Math.PI / 2 - step * 0.46;
                  const next = inside.includes((i + 1) % ring.length);
                  const a1 = i * step - Math.PI / 2 + step * (next ? 0.54 : 0.46);
                  const pt = (a: number) => `${S / 2 + rr * Math.cos(a)} ${H / 2 + rr * Math.sin(a)}`;
                  return <path key={i} className="arc" d={`M${pt(a0)}A${rr} ${rr} 0 0 1 ${pt(a1)}`} />;
                })}
                <title>{b.name}</title>
              </g>
            );
          })}
          {[...d.ties]
            .filter(t => passes(t, only))
            .sort((a, b) => Number(!!a.war) - Number(!!b.war))
            .map(t => {
              const on = !chosen || t.a === sel || t.b === sel;
              return (
                <path
                  key={`${t.a} ${t.b}`}
                  className={`tie ${t.war ? 'war' : hostile(t) ? 'foe' : friendly(t) ? 'friend' : 'kin'}`}
                  d={path(t)}
                  strokeWidth={t.war ? 4 : t.ally ? 4 : 1.2 + Math.abs(t.op) * 2.6}
                  opacity={on ? (chosen ? 0.95 : 0.62) : 0.06}
                />
              );
            })}
          {d.ties
            .filter(
              t =>
                t.kin && passes(t, only) && !(only === 'enemies') && (!chosen || t.a === sel || t.b === sel),
            )
            .map(t => (
              <path key={`k${t.a} ${t.b}`} className="tie wed" d={path(t)} />
            ))}
          {ring.map(n => {
            const q = at.get(n.id)!;
            const r = 6 + 12 * Math.sqrt(n.mil / top);
            const left = Math.cos(q.a) < -0.01;
            const lr = R + (small ? 46 : 50);
            const dim = chosen && n.id !== sel && !near.has(n.id);
            const deg = (q.a * 180) / Math.PI;
            return (
              <g
                key={n.id}
                className="realm"
                role="button"
                tabIndex={0}
                aria-pressed={n.id === sel}
                aria-label={n.stem}
                opacity={dim ? 0.3 : 1}
                onClick={ev => {
                  ev.stopPropagation();
                  setSel(n.id === sel ? 0 : n.id);
                }}
                onKeyDown={ev => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    setSel(n.id === sel ? 0 : n.id);
                  }
                }}
              >
                <circle cx={q.x} cy={q.y} r={Math.max(20, r + 6)} fill="transparent" />
                <circle cx={q.x} cy={q.y} r={r} fill={css(n.color)} className={n.id === sel ? 'on' : ''} />
                <text
                  transform={`translate(${S / 2 + lr * Math.cos(q.a)} ${H / 2 + lr * Math.sin(q.a)}) rotate(${left ? deg + 180 : deg})`}
                  textAnchor={left ? 'end' : 'start'}
                  dominantBaseline="middle"
                >
                  {n.stem}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="webside">
          {chosen ? (
            <>
              <h4>
                <Rich s={chosen.name} />
              </h4>
              <p>Ruled by {chosen.ruler}.</p>
              {mine.length ? (
                <ul className="ties">
                  {[...mine]
                    .sort((a, b) => Number(!!b.war) - Number(!!a.war) || a.op - b.op)
                    .map(t => {
                      const o = ring.find(n => n.id === (t.a === sel ? t.b : t.a))!;
                      return (
                        <li key={o.id}>
                          <div className="row">
                            <Rich s={o.name} />
                            <span className={hostile(t) ? 'bad' : friendly(t) ? 'good' : ''}>
                              {t.war
                                ? 'at war'
                                : t.ally
                                  ? 'allies'
                                  : hostile(t)
                                    ? 'enemies'
                                    : friendly(t)
                                      ? 'friends'
                                      : 'uneasy'}
                              {t.kin ? ', married' : ''}
                            </span>
                          </div>
                          {t.war && <small>The {t.war}.</small>}
                          {t.grief && hostile(t) && (
                            <small>
                              Held against one by the other: <Rich s={t.grief} />.
                            </small>
                          )}
                        </li>
                      );
                    })}
                </ul>
              ) : (
                <p>No strong feelings about any of the others.</p>
              )}
            </>
          ) : (
            <ul className="key">
              <li className="friend">Friends, thicker when sworn allies</li>
              <li className="foe">Enemies</li>
              <li className="war">At war now</li>
              <li className="wed">Ruling houses joined by marriage</li>
            </ul>
          )}
          {pacts.length > 0 && <h4>{chosen ? 'Pacts it is part of, or the target of' : 'Pacts in force'}</h4>}
          {pacts.map(b => (
            <Pact key={b.id} b={b} plain={!chosen} />
          ))}
          {!pacts.length && !chosen && (
            <p>No pact is in force this year. Everyone sleeps with one eye open.</p>
          )}
        </div>
      </div>
      {!chosen && d.old.length > 0 && (
        <details>
          <summary>Pacts that ended</summary>
          <div className="oldpacts">
            {d.old.map(b => (
              <Pact key={b.id} b={b} plain />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
