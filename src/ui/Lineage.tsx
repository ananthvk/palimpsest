import { useEffect, useMemo, useState } from 'react';
import type { HouseD } from '../protocol';
import { E } from './engine';
import { show } from './Inspector';
import { css, tongueColor } from '../render/paint';
interface Node {
  id: number;
  name: string;
  born: number;
  died: number;
  parents: number[];
  color: string;
  size: number;
  kids: Node[];
  row: number;
}
/** Who grew out of whom. Time runs left to right; a branch leaves its parent in the year it was born. */
export function Lineage({ kind }: { kind: 'faiths' | 'tongues' }) {
  const { rows, now } = useMemo(() => {
    const now = E.f?.year ?? 0;
    const src: Node[] =
      kind === 'faiths'
        ? [...E.rels.values()]
            .filter(r => !r.folk)
            .map(r => ({
              id: r.id,
              name: r.name,
              born: r.born,
              died: r.died,
              parents: r.parents,
              color: css(r.color),
              size: r.pop,
              kids: [],
              row: 0,
            }))
        : [...E.culs.values()].map(c => ({
            id: c.id,
            name: c.name,
            born: c.born,
            died: c.died,
            parents: c.parents,
            color: `rgb(${tongueColor(c).map(Math.round).join(',')})`,
            size: c.pop,
            kids: [],
            row: 0,
          }));
    const by = new Map(src.map(n => [n.id, n]));
    const roots: Node[] = [];
    for (const n of src) {
      const p = n.parents.map(x => by.get(x)).find(x => x);
      if (p) p.kids.push(n);
      else roots.push(n);
    }
    const rows: Node[] = [];
    const walk = (n: Node) => {
      n.row = rows.length;
      rows.push(n);
      n.kids.sort((a, b) => b.born - a.born).forEach(walk);
    };
    roots.sort((a, b) => a.born - b.born || a.id - b.id).forEach(walk);
    return { rows, now };
  }, [kind]);
  if (!rows.length) return <p>No prophet has spoken yet. Let more years pass.</p>;
  const W = 1000;
  const L = 6;
  const R = 190;
  const rh = 21;
  const X = (y: number) => L + (y / Math.max(1, now)) * (W - L - R);
  const Y = (r: number) => 30 + r * rh;
  const at = new Map(rows.map(n => [n.id, n]));
  const st = now > 1500 ? 500 : now > 600 ? 200 : 100;
  const max = Math.max(...rows.map(n => n.size), 1);
  return (
    <div className="lineage">
      <svg
        viewBox={`0 0 ${W} ${Y(rows.length) + 6}`}
        role="img"
        aria-label={kind === 'faiths' ? 'Family tree of faiths' : 'Family tree of peoples'}
      >
        {Array.from({ length: Math.floor(now / st) + 1 }, (_, i) => (
          <g key={i}>
            <line x1={X(i * st)} x2={X(i * st)} y1={18} y2={Y(rows.length)} stroke="#c8d5d1" />
            <text x={X(i * st)} y={12} textAnchor="middle" className="tick">
              {i * st}
            </text>
          </g>
        ))}
        {rows.map(n => {
          const y = Y(n.row);
          const w = n.died ? 2 : 2 + 8 * Math.sqrt(n.size / max);
          const e = n.died || now;
          return (
            <g
              key={n.id}
              className="twig"
              tabIndex={0}
              role="button"
              aria-label={n.name}
              onClick={() => show({ kind: kind === 'faiths' ? 'religion' : 'culture', id: n.id })}
              onKeyDown={k => {
                if (k.key === 'Enter') show({ kind: kind === 'faiths' ? 'religion' : 'culture', id: n.id });
              }}
            >
              {n.parents.map((p, i) => {
                const q = at.get(p);
                return q ? (
                  <path
                    key={p}
                    d={`M${X(n.born)} ${Y(q.row)} V${y}`}
                    stroke={q.color}
                    strokeWidth={1.6}
                    strokeDasharray={i ? '2 3' : undefined}
                    fill="none"
                  />
                ) : null;
              })}
              <line
                x1={X(n.born)}
                x2={Math.max(X(n.born) + 2, X(e))}
                y1={y}
                y2={y}
                stroke={n.color}
                strokeWidth={w}
                strokeLinecap="round"
                opacity={n.died ? 0.6 : 1}
              />
              <rect
                x={X(n.born)}
                y={y - rh / 2}
                width={X(e) - X(n.born) + 180}
                height={rh}
                fill="transparent"
              />
              <text x={X(e) + 9} y={y + 4.5} className={n.died ? 'gone' : ''}>
                {n.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Ruling families as bars over time. A second lane means a second throne held at once. */
export function Houses() {
  const [hs, set] = useState<HouseD[] | null>(null);
  useEffect(() => {
    void E.ask<HouseD[]>('houses', 0).then(x => set(x ?? []));
  }, []);
  if (!hs) return <p>Reading the parish registers</p>;
  if (!hs.length) return <p>No one has worn a crown yet. Let more years pass.</p>;
  const now = E.f?.year ?? 1;
  const t0 = Math.min(...hs.map(h => h.from));
  const W = 1000;
  const L = 210;
  const X = (y: number) => L + ((y - t0) / Math.max(1, now - t0)) * (W - L - 8);
  const lh = 9;
  let y = 26;
  const rows = hs.map(h => {
    const r = { h, y };
    y += Math.max(30, h.lanes * lh + 12);
    return r;
  });
  const span = now - t0;
  const st = span > 1500 ? 500 : span > 600 ? 200 : 100;
  const first = Math.ceil(t0 / st) * st;
  return (
    <div className="lineage">
      <p>
        The thirty families that ruled longest. Each colour is a realm; bars side by side are crowns worn at
        the same time.
      </p>
      <svg viewBox={`0 0 ${W} ${y + 4}`} role="img" aria-label="Ruling houses over time">
        {Array.from({ length: Math.floor((now - first) / st) + 1 }, (_, i) => first + i * st).map(v => (
          <g key={v}>
            <line x1={X(v)} x2={X(v)} y1={18} y2={y} stroke="#c8d5d1" />
            <text x={X(v)} y={12} textAnchor="middle" className="tick">
              {v}
            </text>
          </g>
        ))}
        {rows.map(({ h, y }) => (
          <g key={h.id}>
            <text x={0} y={y + 9} className="house">
              {h.name.replace(/^House of /, '').replace(/^The House of /, '')}
            </text>
            <text x={0} y={y + 22} className="tick">
              {h.people}, {h.rulers} {h.rulers === 1 ? 'ruler' : 'rulers'}
            </text>
            {h.seats.map((s, i) => (
              <rect
                key={i}
                className="seat"
                tabIndex={0}
                role="button"
                aria-label={`${s.name}, ${s.from} to ${s.to}`}
                x={X(s.from)}
                y={y + s.lane * lh}
                width={Math.max(2, X(s.to) - X(s.from))}
                height={lh - 1.5}
                fill={css(s.color)}
                onClick={() => show({ kind: 'polity', id: s.pol })}
                onKeyDown={k => {
                  if (k.key === 'Enter') show({ kind: 'polity', id: s.pol });
                }}
              >
                <title>{`${s.name}, ${s.from} to ${s.to}. Longest reign of the house: ${h.best}`}</title>
              </rect>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
