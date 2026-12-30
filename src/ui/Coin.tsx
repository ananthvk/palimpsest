// A picture of one piece of money, from what the world knows about it: what it is made of, the shape it was struck in,
// what is on it, and how thin it has become. No two moneys look alike, and the same one always looks the same.
import { useEffect, useRef } from 'react';
import type { CoinD } from '../game/moneybook';
import { css } from '../render/paint';
import { beast, plant } from '../render/life';

import { nature } from '../game/nature';
import { E } from './engine';
import { Arms, Mask, Portrait } from './Heraldry';
import { Written } from './Written';
import './css/money.css';

/** Outlines in a box of 100 by 100. */
const OUTLINE: Record<CoinD['shape'], string> = {
  round: 'M50 4a46 46 0 1 0 .01 0Z',
  holed: 'M50 4a46 46 0 1 0 .01 0ZM41 41v18h18V41Z',
  square: 'M10 10H90V90H10Z',
  sided: 'M32 5H68L95 32V68L68 95H32L5 68V32Z',
  knife: 'M22 6C50 2 80 14 84 40 78 34 68 32 60 34L56 78A11 11 0 1 1 42 78L40 40Z',
  bar: 'M20 22 80 14 88 78 12 86Z',
  shell: 'M50 90C36 88 10 58 12 40 14 20 34 10 50 10S86 20 88 40C90 58 64 88 50 90Z',
  crystal: 'M50 4 74 26 68 82 50 96 32 82 26 26Z',
  clay: 'M14 24Q50 12 86 24 92 50 86 76 50 88 14 76 8 50 14 24Z',
  string: 'M50 6a44 44 0 1 0 .01 0ZM50 24a26 26 0 1 1-.01 0Z',
  head: 'M22 10C24 26 34 28 38 30H62C66 28 76 26 78 10 90 26 80 40 70 42L64 80Q50 96 36 80L30 42C20 40 10 26 22 10Z',
  block: 'M8 34 50 16 92 34V68L50 88 8 68Z',
  bolt: 'M12 28H78Q92 28 92 50T78 72H12Q22 50 12 28Z',
  sack: 'M36 20 32 8H68L64 20C92 40 92 92 50 92S8 40 36 20Z',
  disc: 'M50 4a46 46 0 1 0 .01 0ZM50 40a10 10 0 1 1-.01 0Z',
  pelt: 'M30 8 50 16 70 8 74 26 92 34 80 48 86 82 66 78 50 94 34 78 14 82 20 48 8 34 26 26Z',
  plume: 'M50 96C46 70 20 60 28 28 34 10 50 6 50 4 50 6 66 10 72 28 80 60 54 70 50 96Z',
  tally: 'M34 6H66V94H34Z',
};
const STRUCK = ['round', 'holed', 'square', 'sided', 'bar', 'disc'];

/** Marks across the thing itself, for money that nobody struck. */
function grain(shape: CoinD['shape']): string {
  switch (shape) {
    case 'shell':
      return 'M50 88C42 60 34 34 28 20M50 88C48 58 46 32 44 14M50 88C52 58 54 32 56 14M50 88C58 60 66 34 72 20';
    case 'crystal':
      return 'M26 26 50 34 74 26M50 34V96M32 82 50 76 68 82';
    case 'string':
      return Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return `M${50 + 26 * Math.cos(a)} ${50 + 26 * Math.sin(a)}L${50 + 44 * Math.cos(a)} ${50 + 44 * Math.sin(a)}`;
      }).join('');
    case 'block':
      return 'M8 34 50 52 92 34M50 52V88';
    case 'bolt':
      return 'M24 28Q34 50 24 72M40 28Q50 50 40 72M56 28Q66 50 56 72M72 28Q82 50 72 72';
    case 'sack':
      return 'M36 20Q50 26 64 20M34 24Q50 32 66 24';
    case 'plume':
      return 'M50 96V12M50 70 30 50M50 70 70 50M50 52 30 32M50 52 70 32M50 36 36 20M50 36 64 20';
    case 'tally':
      return 'M34 20H50M34 28H50M34 36H58M34 48H50M34 56H50M34 64H58M34 76H50';
    case 'pelt':
      return 'M50 26V80M40 36 34 60M60 36 66 60';
    case 'head':
      return 'M42 46v3M58 46v3M44 78h12';
    case 'clay':
      return 'M24 38H76M24 50H70M24 62H60';
    default:
      return '';
  }
}
export function Coin({ c, size = 84 }: { c: CoinD; size?: number }) {
  const id = `coin${c.id}y${c.face?.y ?? 0}s${size}`;
  if (c.form === 'note') return <Note c={c} size={size} />;
  if (c.form === 'ledger' || c.form === 'energy') return <Number_ c={c} size={size} />;
  const struck = c.form === 'coin';
  const fine = c.face?.fine ?? 1;
  return (
    <span className={`coin ${struck ? 'struck' : ''}`} style={{ width: size, height: size }} title={c.name}>
      <svg viewBox="-4 -4 108 108" aria-label={`A ${c.unit}`} role="img">
        <defs>
          <linearGradient id={id} x1="0.15" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor={css(shade(c.color, 1.32))} />
            <stop offset="0.5" stopColor={css(c.color)} />
            <stop offset="1" stopColor={css(shade(c.color, 0.62))} />
          </linearGradient>
        </defs>
        <path
          d={OUTLINE[c.shape]}
          fill={`url(#${id})`}
          fillRule="evenodd"
          stroke={css(shade(c.color, 0.4))}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {struck && STRUCK.includes(c.shape) && (
          <path
            d={OUTLINE[c.shape].split('M41')[0]}
            transform="translate(7 7) scale(.86)"
            fill="none"
            stroke={css(shade(c.color, 0.5))}
            strokeWidth="2"
            strokeDasharray={c.seed % 3 ? '0.1 4.6' : undefined}
            strokeLinecap="round"
          />
        )}
        {!struck && (
          <path d={grain(c.shape)} fill="none" stroke={css(shade(c.color, 0.5))} strokeWidth="2.2" />
        )}
        {struck && fine < 0.7 && (
          <path
            d="M78 12 90 24M10 70 18 84M60 90 74 86"
            stroke="#7a4a2a"
            strokeWidth={6 * (1 - fine)}
            opacity=".55"
          />
        )}
      </svg>
      {struck && c.shape !== 'knife' && <Face c={c} size={size} />}
    </span>
  );
}
/** What is stamped on it: the ruler of that day, the arms, a god, a beast, a plant, or only words. */
function Face({ c, size }: { c: CoinD; size: number }) {
  const s = size * 0.56;
  const box = `face ${c.shape === 'holed' ? 'round-hole' : ''}`;
  if (c.shape === 'holed') return null;
  if (c.mark === 'ruler' && c.face) {
    return (
      <i className={`${box} head`} style={{ width: s, height: s }}>
        <Portrait
          s={{
            ...c.face,
            people: c.cul,
            mad: false,
            blessed: false,
            traits: [],
          }}
        />
      </i>
    );
  }
  if (c.mark === 'arms' && c.by === 'realm') {
    return (
      <i className={box}>
        <Arms id={c.who} size={s * 0.72} />
      </i>
    );
  }
  if (c.mark === 'god' && c.god) {
    return (
      <i className={box}>
        <Mask name={c.god.name} temper="harvest" color={c.god.color} size={s} />
      </i>
    );
  }
  if (c.mark === 'beast' || c.mark === 'plant') return <Living c={c} size={s} box={box} />;
  return (
    <i className={box}>
      <Words c={c} size={s} />
    </i>
  );
}
function Words({ c, size }: { c: CoinD; size: number }) {
  const s = E.culs.get(c.cul)?.scr;
  if (!s) return <b style={{ fontSize: size * 0.3 }}>{c.unit}</b>;
  return <Written s={s} text={c.unit} size={size / 4.2} wide={4} tall={3} label={c.unit} />;
}
/** A beast or plant of that country, the same one the encyclopedia knows. */
function Living({ c, size, box }: { c: CoinD; size: number; box: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = cv.current?.getContext('2d');
    if (!g || !E.m) return;
    const n = nature(E.m);
    g.clearRect(0, 0, 200, 150);
    if (c.mark === 'beast') {
      const all = n.beasts.filter(b => !b.died && b.folk === undefined && !b.sea);
      if (all.length) beast(g, all[c.seed % all.length], 200, 150);
    } else if (n.plants.length) plant(g, n.plants[c.seed % n.plants.length], 200, 150);
  }, [c.id]);
  return (
    <i className={box}>
      <canvas ref={cv} width={200} height={150} style={{ width: size * 1.15 }} />
    </i>
  );
}
/** Paper: a frame of waves nobody can copy by hand, the arms or a mark, and the word for it. */
function Note({ c, size }: { c: CoinD; size: number }) {
  const ink = css(shade(c.color, 0.45));
  const waves = Array.from({ length: 5 }, (_, i) => {
    const a = 3 + ((c.seed >> i) % 5);
    let d = `M4 ${10 + i * 11}`;
    for (let x = 4; x < 116; x += 8) d += `q4 ${x % 16 ? a : -a} 8 0`;
    return d;
  }).join('');
  return (
    <span className="coin paper" style={{ width: size * 1.5, height: size * 0.82 }} title={c.name}>
      <svg viewBox="0 0 120 66" role="img" aria-label={`A note of one ${c.unit}`}>
        <rect
          x="1"
          y="1"
          width="118"
          height="64"
          rx="2"
          fill={css(shade(c.color, 1.6))}
          stroke={ink}
          strokeWidth="1.6"
        />
        <path d={waves} fill="none" stroke={ink} strokeWidth=".7" opacity=".45" />
        <rect x="6" y="6" width="108" height="54" fill="none" stroke={ink} strokeWidth="1" />
      </svg>
      <Face c={{ ...c, shape: 'round' }} size={size * 0.86} />
    </span>
  );
}
function Number_({ c, size }: { c: CoinD; size: number }) {
  return (
    <span className="coin number" style={{ width: size * 1.3, height: size * 0.7 }} title={c.name}>
      <b>{(((c.seed * 7919) % 90000) / 100 + 100).toFixed(2)}</b>
      <small>{c.unit}</small>
    </span>
  );
}
function shade(c: number, k: number): number {
  const q = (s: number) => {
    const v = (c >> s) & 255;
    return Math.round(k <= 1 ? v * k : v + (255 - v) * Math.min(1, k - 1));
  };
  return (q(16) << 16) | (q(8) << 8) | q(0);
}
