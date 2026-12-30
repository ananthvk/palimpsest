// A year drawn as a wheel: months round the edge, the figures the sun passes outside them, days as fine marks, and a hand
// at the present day. A calendar made of two rounds of names is drawn as two wheels that turn against each other.
import { heavensOf, alongPath, gap, sunAt, type Heavens } from '../sim/sky';
import { E } from './engine';
import type { CalendarD, FigureD } from '../game/sky';

const TAU = Math.PI * 2;
const TINT = { cold: '#7f9fae', warming: '#8fb08a', warm: '#d9a848', cooling: '#b8705a' } as const;
const xy = (r: number, a: number) => [r * Math.sin(a * TAU), -r * Math.cos(a * TAU)] as const;
const at2 = (r: number, a: number) =>
  xy(r, a)
    .map(v => v.toFixed(2))
    .join(' ');
/** A piece of a ring, from one share of the round to another. */
function sector(r0: number, r1: number, a: number, b: number): string {
  const big = b - a > 0.5 ? 1 : 0;
  return `M${at2(r1, a)}A${r1} ${r1} 0 ${big} 1 ${at2(r1, b)}L${at2(r0, b)}A${r0} ${r0} 0 ${big} 0 ${at2(r0, a)}Z`;
}
/** Letters run along the ring, and are turned round in the lower half so that nobody has to stand on their head. */
function curve(r: number, a: number, b: number): { d: string; flip: boolean } {
  const m = (a + b) / 2;
  const flip = m > 0.25 && m < 0.75;
  return flip
    ? { d: `M${at2(r + 7, b)}A${r + 7} ${r + 7} 0 0 0 ${at2(r + 7, a)}`, flip }
    : { d: `M${at2(r, a)}A${r} ${r} 0 0 1 ${at2(r, b)}`, flip };
}
export function CalendarWheel({ c, figures, at }: { c: CalendarD; figures: FigureD[]; at: number }) {
  if (c.rounds) return <Rounds c={c} at={at} />;
  const total = c.months.reduce((a, m) => a + m.days, 0) + c.outside;
  const h = heavensOf(E.m!.cfg);
  let past = 0;
  const parts = c.months.map(m => {
    const a = past / total;
    past += m.days;
    return { m, a, b: past / total };
  });
  const now = parts.findIndex(p => at >= p.a && at < p.b);
  const follows = c.kind === 'sun' || c.kind === 'both' || c.kind === 'harvest' || c.kind === 'flood';
  return (
    <svg
      className="wheel"
      viewBox="-160 -160 320 320"
      role="img"
      aria-label={`A year of ${c.months.length} months`}
    >
      <circle r={157} className="rim" />
      <circle r={118} className="rim" />
      {follows && <Signs figures={figures} c={c} h={h} at={at} />}
      {parts.map((p, i) => {
        const id = `mo${c.id}x${i}`;
        const k = curve(100, p.a, p.b);
        const room = (p.b - p.a) * TAU * 100;
        const size = Math.min(12.5, (room / (p.m.name.length + 1)) * 1.95);
        return (
          <g key={i}>
            <path
              d={sector(86, 117, p.a, p.b)}
              fill={TINT[p.m.season]}
              className={i === now ? 'month now' : 'month'}
            >
              <title>{`${p.m.name}. ${p.m.gloss}. ${p.m.days} days`}</title>
            </path>
            <path id={id} d={k.d} fill="none" />
            <text className="mname" style={{ fontSize: Math.max(6.5, size) }}>
              <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
                {p.m.name}
              </textPath>
            </text>
          </g>
        );
      })}
      {c.outside > 0 && (
        <path d={sector(86, 117, past / total, 0.99999)} className="outside">
          <title>{`${c.outside} days outside the months`}</title>
        </path>
      )}
      <Marks n={Math.min(400, total)} />
      <g transform={`rotate(${at * 360})`} className="hand">
        <path d="M0 -84L-4.5 -60L0 -64L4.5 -60Z" />
        <path d="M0 -118L0 -157" />
      </g>
      <Middle c={c} />
    </svg>
  );
}
function Marks({ n }: { n: number }) {
  const step = n > 200 ? 5 : 1;
  let fine = '';
  let bold = '';
  for (let i = 0; i < n; i++) {
    if (i % step) continue;
    const a = i / n;
    if (i % (step * 5)) fine += `M${at2(85, a)}L${at2(81, a)}`;
    else bold += `M${at2(85, a)}L${at2(77, a)}`;
  }
  return (
    <>
      <path d={fine} className="mark" />
      <path d={bold} className="mark bold" />
    </>
  );
}
/** The year in the middle, as large as its number allows. */
function Middle({ c }: { c: CalendarD }) {
  const reign = /^year (\d+) of/.exec(c.say)?.[1];
  const big = c.n ? String(c.n) : (reign ?? '');
  return (
    <>
      {big && (
        <text className="yearnum" y={10} style={{ fontSize: big.length > 4 ? 36 : 44 }}>
          {big}
        </text>
      )}
      <text className="yearword" y={big ? -30 : -6}>
        {big ? 'Year' : 'Years here'}
      </text>
      <text className="yearword" y={big ? 32 : 14}>
        {big ? (c.month.length < 14 ? `${c.day} ${c.month}` : `Day ${c.day} of none`) : 'have no numbers'}
      </text>
    </>
  );
}
/** Small drawings of the figures, where the sun meets them. */
function Signs({ figures, c, h, at }: { figures: FigureD[]; c: CalendarD; h: Heavens; at: number }) {
  // The wheel turns with the seasons: its top is the first day of the year in this calendar.
  const zero = c.at;
  const list = figures
    .filter(f => f.sun >= 0)
    .map(f => ({ f, a: (((gap(f.sun, sunAt(0)) + zero) % 1) + 1) % 1 }))
    .sort((p, q) => p.a - q.a);
  void at;
  let last = -1;
  return (
    <>
      {list.map(({ f, a }) => {
        if (a - last < 0.045) return null;
        last = a;
        const [x, y] = xy(137, a);
        return (
          <g key={f.id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className="sign">
            <title>{`${f.name}, ${f.gloss}`}</title>
            <Tiny f={f} h={h} />
          </g>
        );
      })}
    </>
  );
}
/** A figure flattened and fitted into a small circle. */
export function Tiny({ f, h, r = 14 }: { f: FigureD; h: Heavens; r?: number }) {
  const mid = alongPath(h, h.stars[f.lines[0][0]].v)[0];
  const place = (i: number) => {
    const [along, above] = alongPath(h, h.stars[i].v);
    return [-gap(along, mid) * 360 * Math.cos((above * Math.PI) / 180), -above];
  };
  const pts = f.lines.map(([a, b]) => [place(a), place(b)]);
  const all = pts.flat();
  const [x0, x1] = [Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0]))];
  const [y0, y1] = [Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[1]))];
  const k = (r * 2) / Math.max(x1 - x0, y1 - y0, 1);
  const q = (p: number[]) => [
    ((p[0] - (x0 + x1) / 2) * k).toFixed(1),
    ((p[1] - (y0 + y1) / 2) * k).toFixed(1),
  ];
  return (
    <>
      <path d={pts.map(([a, b]) => `M${q(a).join(' ')}L${q(b).join(' ')}`).join('')} />
      {all.map((p, i) => (
        <circle key={i} cx={q(p)[0]} cy={q(p)[1]} r={1.5} />
      ))}
    </>
  );
}
/** Two toothed wheels, one for each round of names. */
function Rounds({ c, at }: { c: CalendarD; at: number }) {
  const [a, b] = c.rounds!;
  const day = Math.floor(at * a * b);
  const tooth = 330 / b;
  const ra = Math.max(26, (a * tooth) / TAU);
  const rb = (b * tooth) / TAU;
  return (
    <svg
      className="wheel"
      viewBox="-160 -160 320 320"
      role="img"
      aria-label={`Two rounds of ${a} and ${b} days`}
    >
      <g transform={`translate(${-(rb + 6)} 0)`}>
        <Gear n={a} r={ra * 1.5} turn={((day % a) + 0.5) / a - 0.25} />
      </g>
      <g transform={`translate(${ra * 1.5 - rb * 0.1} 0)`}>
        <Gear n={b} r={rb * 1.5} turn={0.25 - ((day % b) + 0.5) / b} />
      </g>
      <text className="yearword" y={-128}>
        {c.n ? `Year ${c.n}` : 'Years here have no numbers'}
      </text>
      <text className="yearword" y={140}>
        Day {(day % a) + 1} of {a}, day {(day % b) + 1} of {b}
      </text>
    </svg>
  );
}
function Gear({ n, r, turn }: { n: number; r: number; turn: number }) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const s = (q: number) => (i + q) / n;
    d += `${i ? 'L' : 'M'}${at2(r, s(0))}L${at2(r, s(0.18))}L${at2(r + 9, s(0.3))}L${at2(r + 9, s(0.7))}L${at2(r, s(0.82))}`;
  }
  return (
    <g transform={`rotate(${turn * 360})`} className="gear">
      <path d={`${d}Z`} />
      <circle r={r * 0.62} />
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = xy(r * 0.82, (i + 0.5) / n);
        return <circle key={i} cx={x} cy={y} r={i ? 1.6 : 4} className={i ? 'dot' : 'dot one'} />;
      })}
    </g>
  );
}
