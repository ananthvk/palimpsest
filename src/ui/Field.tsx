// A game seen from above: the ground it is played on, what has to be done there, and everybody in the middle of doing it.
import type { GameCard } from '../game/games';
import type { AimKey, GroundKey, ThingKey } from '../sim/games/kinds';

const [W, H] = [300, 170];
const [HOME, AWAY] = ['#a8324a', '#16313b'];
const GROUND: Record<GroundKey, [fill: string, mark: string]> = {
  field: ['#a9bd7a', '#8fa663'],
  hill: ['#b7b483', '#9a9768'],
  ice: ['#d3e6ea', '#b2d0d8'],
  sand: ['#dcc68f', '#c7ae72'],
  water: ['#7fb0bd', '#a3c9d2'],
  streets: ['#c9bfae', '#a89c88'],
  forest: ['#7f9b69', '#5d7a4c'],
  saddle: ['#b6bc7c', '#9ca265'],
  court: ['#cfb89a', '#b09674'],
  screen: ['#1d2540', '#3b4a7d'],
  sky: ['#232a3f', '#5b688f'],
};
/** The same numbers for the same game, so that the picture never changes. */
const roll = (id: number, k: number) => {
  const x = Math.sin(id * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function Marks({ id, g }: { id: number; g: GroundKey }) {
  const mark = GROUND[g][1];
  if (g === 'hill') {
    return [0, 1, 2, 3].map(k => (
      <ellipse key={k} cx={W * 0.55} cy={H * 0.5} rx={132 - k * 32} ry={74 - k * 18} fill="none" stroke={mark} strokeWidth={2} />
    ));
  }
  if (g === 'streets') {
    return Array.from({ length: 14 }, (_, k) => {
      const top = k % 2 === 0;
      const x = 6 + Math.floor(k / 2) * 43;
      const h = 26 + roll(id, k) * 16;
      return <rect key={k} x={x} y={top ? 4 : H - 4 - h} width={34} height={h} fill={mark} rx={2} />;
    });
  }
  if (g === 'court') return <rect x={14} y={14} width={W - 28} height={H - 28} fill="none" stroke={mark} strokeWidth={7} />;
  return Array.from({ length: 26 }, (_, k) => {
    const [x, y] = [roll(id, k) * W, roll(id, k + 50) * H];
    if (g === 'forest') return <circle key={k} cx={x} cy={y} r={6 + roll(id, k + 90) * 7} fill={mark} />;
    if (g === 'sky' || g === 'screen') return <circle key={k} cx={x} cy={y} r={1.2} fill={mark} />;
    return <path key={k} d={`M${x} ${y}q6 -4 12 0`} fill="none" stroke={mark} strokeWidth={2} />;
  });
}
function Goal({ aim }: { aim: AimKey }) {
  const line = { stroke: '#fff', strokeWidth: 2.5, fill: 'none', opacity: 0.9 };
  switch (aim) {
    case 'carry':
      return <path d={`M34 18V${H - 18}M${W - 34} 18V${H - 18}`} {...line} />;
    case 'topple':
      return (
        <>
          <path d={`M30 ${H / 2 - 16}v32M${W - 30} ${H / 2 - 16}v32`} {...line} strokeWidth={6} />
          <path d={`M30 ${H / 2 - 34}a34 34 0 0 1 0 68M${W - 30} ${H / 2 - 34}a34 34 0 0 0 0 68`} {...line} strokeDasharray="4 5" />
        </>
      );
    case 'first':
      return <path d={`M24 ${H - 30}C80 ${H - 150} 150 ${H + 10} 200 60S270 40 278 24`} {...line} strokeDasharray="7 6" />;
    case 'stand':
      return <circle cx={W / 2} cy={H / 2} r={58} {...line} />;
    case 'aloft':
      return <path d={`M${W / 2} 16V${H - 16}M26 16H${W - 26}V${H - 16}H26Z`} {...line} />;
    case 'far':
      return <path d={`M46 24V${H - 24}M130 30q12 55 0 110M190 26q15 59 0 118M250 22q18 63 0 126`} {...line} />;
    case 'hold':
      return (
        <>
          <circle cx={W / 2} cy={H / 2} r={22} {...line} />
          <path d={`M${W / 2} ${H / 2 - 5}v-14l12 4l-12 4`} {...line} />
        </>
      );
    case 'find':
      return <path d={`M${W - 58} 34l14 14m0 -14l-14 14`} {...line} strokeWidth={4} />;
  }
}
function Thing({ t, x, y }: { t: ThingKey; x: number; y: number }) {
  const edge = { stroke: '#16313b', strokeWidth: 1.5 };
  switch (t) {
    case 'ball':
      return <circle cx={x} cy={y} r={5.5} fill="#8a5a34" {...edge} />;
    case 'stone':
      return <ellipse cx={x} cy={y} rx={7} ry={5} fill="#8d9296" {...edge} />;
    case 'hoop':
      return <circle cx={x} cy={y} r={8} fill="none" stroke="#6d4a24" strokeWidth={3} />;
    case 'spear':
      return <path d={`M${x - 18} ${y + 6}L${x + 18} ${y - 6}`} stroke="#6d4a24" strokeWidth={3} />;
    case 'sack':
      return <path d={`M${x - 7} ${y + 7}q-3 -12 7 -15q10 3 7 15z`} fill="#d8c08a" {...edge} />;
    case 'torch':
      return <path d={`M${x} ${y + 9}v-9m0 0q-7 -5 0 -13q7 8 0 13`} fill="#e59a2f" {...edge} />;
    case 'head':
      return <path d={`M${x - 6} ${y - 7}h12v9l-6 7l-6 -7z`} fill="#a87a45" {...edge} />;
    case 'boat':
      return <path d={`M${x - 20} ${y}q20 -11 40 0q-20 11 -40 0`} fill="#8a5a34" {...edge} />;
    case 'light':
      return <circle cx={x} cy={y} r={4} fill="#f2d24b" />;
    default:
      return null;
  }
}
export function Field({ g }: { g: GameCard }) {
  const each = g.side === 1 ? 1 : g.two ? Math.min(9, g.side || 9) : 5;
  const mid = g.aim === 'stand' || g.aim === 'hold';
  const spot = (k: number, home: boolean): [number, number] => {
    const [a, b] = [roll(g.id, k + 200), roll(g.id, k + 300)];
    if (mid) {
      const turn = (k / (each * 2)) * Math.PI * 2 + a;
      const far = 16 + b * 34;
      return [W / 2 + Math.cos(turn) * far * 1.2, H / 2 + Math.sin(turn) * far];
    }
    if (g.aim === 'first') return [40 + a * 190, H - 60 - a * 40 + b * 26];
    if (g.aim === 'far') return [22 + a * 18, 34 + b * 100];
    return [home ? 50 + a * 110 : W - 50 - a * 110, 28 + b * (H - 56)];
  };
  const all = Array.from({ length: each * 2 }, (_, k) => ({ at: spot(k, k < each), home: k < each }));
  const holds = all[Math.floor(roll(g.id, 7) * all.length)].at;
  const place: [number, number] = g.aim === 'far' ? [205 + roll(g.id, 8) * 40, 60 + roll(g.id, 9) * 50] : [holds[0] + 9, holds[1] - 7];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${g.name}, seen from above`} className="field">
      <rect width={W} height={H} fill={GROUND[g.ground][0]} />
      <Marks id={g.id} g={g.ground} />
      <Goal aim={g.aim} />
      {all.map((p, k) => (
        <g key={k}>
          {g.ground === 'saddle' && <ellipse cx={p.at[0]} cy={p.at[1] + 3} rx={10} ry={4.5} fill="#7a5230" />}
          <circle cx={p.at[0]} cy={p.at[1]} r={4.6} fill={p.home ? HOME : AWAY} stroke="#fff" strokeWidth={1.3} />
        </g>
      ))}
      <Thing t={g.thing} x={place[0]} y={place[1]} />
    </svg>
  );
}
