// Coats of arms and faces. Arms are inherited: a realm that breaks away keeps its parent's sign and changes the
// field, so families of realms can be told at a glance. Rulers of one house share a nose, a chin and a head of hair.
import { MindFace } from './Machines';
import { E } from './engine';
import { css } from '../render/paint';
import { figure } from '../render/figure';
import { lookOf } from '../game/ways/look';
import { plainWear } from '../game/ways/wear';
import type { Look } from '../sim/race';
import { Plate } from './Plate';
import type { PolV } from '../protocol';

const num = (s: string | number, k = 0) => {
  let h = 2166136261 ^ Math.imul(k + 1, 0x9e3779b1);
  const t = String(s);
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (q(16) << 16) | (q(8) << 8) | q(0);
};
const lum = (c: number) => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);
const INK = '#16313b';
const GOLD = 0xe5b93c;
const PALE = 0xf5efe0;
/** Signs, drawn in a box from -20 to 20. */
const SIGNS = [
  'M0-18 4.5-6 17-6 7 2 11 14 0 6.5-11 14-7 2-17-6-4.5-6Z',
  'M-14 12-14-6-7 2 0-12 7 2 14-6 14 12Z',
  'M0-17A17 17 0 1 0 14 9 13 13 0 1 1 0-17Z',
  'M-13-17H13L3 0 13 17H-13L-3 0Z',
  'M-17 13-6-9 0 1 6-13 17 13Z',
  'M-17 6Q-12-1-7 6T3 6T13 6L17 6V12Q12 6 7 12T-3 12T-13 12L-17 12ZM-17-6Q-12-13-7-6T3-6T13-6L17-6V0Q12-6 7 0T-3 0T-13 0L-17 0Z',
  'M0-17C10-9 11-1 5 5L13 17H-13L-5 5C-11-1-10-9 0-17Z',
  'M-15-13H-5L-2-9 2-13H15V-4Q15 11 0 17-15 11-15-4Z',
  'M-2 17V4L-13 7-10-2-17-8-8-10-6-17 0-11 6-17 8-10 17-8 10-2 13 7 2 4V17Z',
  'M-16 9 13-17 17-13-9 12-6 16-9 18-16 12ZM16 9-13-17-17-13 9 12 6 16 9 18 16 12Z',
  'M-17 2H17Q14 14 0 14-14 14-17 2ZM-1.5 0V-17Q12-12 12 0ZM-3 0V-14Q-13-8-13 0Z',
  'M0-17 12-5V17H4V6H-4V17H-12V-5Z',
];
/** A realm that has never needed a sign has a plain shield of wood. The edge keeps the colour it has on the map. */
function Bare({ name, size, color }: { name: string; size: number; color: number }) {
  return (
    <svg
      className="arms"
      width={size}
      height={size * 1.2}
      viewBox="0 0 50 60"
      role="img"
      aria-label={`${name} has no arms`}
    >
      <path d="M4 4H46V30Q46 46 25 56 4 46 4 30Z" fill="#d9c49a" stroke={css(color)} strokeWidth="4" />
      <path d="M15 6V50M25 5V55M35 6V50" stroke="#b39a68" strokeWidth="1.4" fill="none" />
    </svg>
  );
}
export function Arms({ id, size = 34 }: { id: number; size?: number }) {
  const v = E.pols.get(id);
  if (!v) return null;
  let r: PolV = v;
  let gen = 0;
  while (gen < 12) {
    const p = r.parent ? E.pols.get(r.parent) : null;
    if (!p) break;
    r = p;
    gen++;
  }
  if (!v.flag) return <Bare name={v.name} size={size} color={v.color} />;
  const f = v.color;
  const dark = lum(f) < 120;
  const second =
    num(id, 3) < 0.5
      ? dark
        ? PALE
        : mix(f, 0x16313b, 0.6)
      : num(id, 4) < 0.5
        ? GOLD
        : mix(f, dark ? 0xffffff : 0x16313b, 0.42);
  const way = gen ? Math.floor(num(id, 5) * 7) : Math.floor(num(id, 5) * 2) * 6;
  const sign = SIGNS[Math.floor(num(r.id * 31 + (E.save?.cfg.seed ?? 0), 6) * SIGNS.length)];
  const clip = `arms${id}`;
  const on = way === 0 || way === 6 ? f : way === 5 ? second : mix(f, second, 0.5);
  const ink = lum(on) < 135 ? PALE : 0x16313b;
  const S = 'M4 4H46V30Q46 46 25 56 4 46 4 30Z';
  return (
    <svg
      className="arms"
      width={size}
      height={size * 1.2}
      viewBox="0 0 50 60"
      role="img"
      aria-label={gen && r.id !== id ? `Arms of ${v.name}, with the sign of ${r.name}` : `Arms of ${v.name}`}
    >
      <clipPath id={clip}>
        <path d={S} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width="50" height="60" fill={css(f)} />
        {way === 1 && <rect x="25" width="25" height="60" fill={css(second)} />}
        {way === 2 && <rect y="29" width="50" height="31" fill={css(second)} />}
        {way === 3 && <path d="M0 0L50 60H0Z" fill={css(second)} />}
        {way === 4 && <path d="M25 0H50V29H0V60H25Z" fill={css(second)} />}
        {way === 5 && <circle cx="25" cy="27" r="19" fill={css(second)} />}
      </g>
      <path
        d={sign}
        transform="translate(25 27) scale(.82)"
        fill={css(ink)}
        stroke={lum(ink) > 200 ? INK : 'none'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {way === 6 && gen > 0 && (
        <path d={S} fill="none" stroke={css(second)} strokeWidth="8" clipPath={`url(#${clip})`} />
      )}
      <path d={S} fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}
export interface Sitter {
  name: string;
  house: string;
  people: number;
  fem: boolean;
  age: number;
  gov: string;
  era: number;
  color: number;
  mad: boolean;
  blessed: boolean;
  traits: [string, number][];
}
/** What their kind looks like, or null for plain humans. */
function kindLook(cul: number): Look | null {
  const f = E.m?.nat?.folk[E.culs.get(cul)?.kind ?? 0];
  return f?.race && f.race.key !== 'human' ? lookOf(f) : null;
}
/** A ruler who is no kind of ape: painted whole, and cropped. */
function StrangePortrait({ s, look }: { s: Sitter; look: Look }) {
  const crowned = ['kingdom', 'empire', 'theocracy'].includes(s.gov);
  return (
    <span className="portrait">
      <Plate
        id={`por${s.name}${s.gov}${s.color}`}
        w={100}
        h={119}
        label={`Portrait of ${s.name}, aged ${s.age}`}
        draw={g => {
          g.fillStyle = css(mix(s.color, 0xeef3ef, 0.72));
          g.fillRect(0, 0, 100, 119);
          const person = look.form === 'person';
          const seed = Math.floor(num(s.name + s.house, 3) * 1e6);
          const outfit = plainWear(1);
          outfit.top.color = s.color;
          outfit.head = { kind: crowned ? 'band' : 'none', color: GOLD };
          figure(
            g,
            { look, tall: 1.75, fem: s.fem, seed, outfit },
            50,
            person ? 330 : 114,
            person ? 290 : 100,
          );
        }}
      />
    </span>
  );
}
export function Portrait({ s }: { s: Sitter }) {
  if (E.f?.minds?.includes(s.name)) return <MindFace name={s.name} />;
  const look = kindLook(s.people);
  if (look && (look.form !== 'person' || look.snout !== 'none' || look.hide !== 'skin')) {
    return <StrangePortrait s={s} look={look} />;
  }
  return <Face s={s} look={look} />;
}
function Face({ s, look }: { s: Sitter; look: Look | null }) {
  const h = (k: number) => num(s.house, k);
  const i = (k: number) => num(s.name + s.house, k);
  const skin = look
    ? mix(look.skin[Math.floor(num(s.people, 11) * look.skin.length)], look.skin[0], h(1) * 0.3)
    : mix(mix(0xf0cfae, 0x7a4c33, num(s.people, 11)), 0xb9785a, h(1) * 0.22);
  const manes = look?.hair ?? [0x2a2220, 0x4b3021, 0x7a4a25, 0x1d1b22, 0xa9713a];
  const old = Math.max(0, Math.min(1, (s.age - 38) / 30));
  const hair = css(
    mix(manes[Math.floor((num(s.people, 12) * 0.6 + h(2) * 0.4) * manes.length)], 0xe4e4e0, old),
  );
  const line = css(mix(skin, 0x3a1c14, 0.62));
  const W = 17 + h(3) * 4;
  const kid = s.age < 15;
  const J = kid ? 16 + s.age * 0.3 : 21 + h(4) * 5;
  const T = (n: string) => s.traits.find(t => t[0] === n)?.[1] ?? 0.5;
  const robe = css(s.color);
  const trim = css(lum(s.color) > 150 ? 0xa8324a : GOLD);
  const smile = (T('Charm') - T('War')) * 4;
  const beard = !s.fem && s.age > 24 && i(5) < (look ? look.beard : 0.62);
  const long = s.fem ? 0.35 + i(6) * 0.65 : i(6) < 0.3 ? 0.5 : 0;
  const eye = 7 + h(7) * 1.6;
  const nose = kid ? 2.5 : 4 + h(8) * 4;
  const hook = (h(9) - 0.5) * 4;
  const modern = s.era >= 6;
  const crown = css(GOLD);
  const top = 48 - J;
  const bw = 1.5 + T('War') * 1.5;
  const br = (T('War') - 0.5) * 3;
  const hat = modern && !['kingdom', 'empire', 'theocracy'].includes(s.gov) ? '' : s.gov;
  return (
    <svg
      className="portrait"
      viewBox="0 -9 100 119"
      role="img"
      aria-label={`Portrait of ${s.name}, aged ${s.age}`}
    >
      <rect y="-9" width="100" height="121" fill={css(mix(s.color, 0xeef3ef, 0.72))} />
      {s.blessed && (
        <>
          <circle cx="50" cy="42" r="37" fill={css(mix(GOLD, 0xffffff, 0.45))} />
          <circle cx="50" cy="42" r="37" fill="none" stroke={crown} strokeWidth="2" strokeDasharray="2 5" />
        </>
      )}
      {long > 0 && (
        <path
          d={`M${50 - W - 4} 44Q${50 - W - 7} ${62 + long * 26} ${50 - W + 1} ${66 + long * 26}H${50 + W - 1}Q${50 + W + 7} ${62 + long * 26} ${50 + W + 4} 44Z`}
          fill={hair}
          stroke={INK}
          strokeWidth="1.6"
        />
      )}
      <g transform={kid ? 'translate(16 -20) scale(.68 1.16)' : undefined}>
        <path
          d="M10 113Q12 86 38 82L50 90 62 82Q88 86 90 113Z"
          fill={modern ? '#2b3e48' : robe}
          stroke={INK}
          strokeWidth="1.8"
        />
        {modern ? (
          <>
            <path d="M40 82 50 102 60 82 55 80H45Z" fill="#f5efe0" stroke={INK} strokeWidth="1.2" />
            <path d="M48 88H52L54 104 50 109 46 104Z" fill={robe} stroke={INK} strokeWidth="1" />
            <path
              d="M22 90 74 113H86L30 86Z"
              fill={trim}
              opacity={s.gov === 'nation' || s.gov === 'union' ? 0 : 1}
            />
          </>
        ) : s.era < 2 ? (
          <path
            d="M12 100Q20 82 38 81L50 94 62 81Q80 82 88 100L78 96 72 102 62 94 50 104 38 94 28 102 22 96Z"
            fill="#8a6a48"
            stroke={INK}
            strokeWidth="1.4"
          />
        ) : (
          <>
            <path d="M36 83 50 100 64 83 68 86 50 109 32 86Z" fill={trim} stroke={INK} strokeWidth="1.2" />
            <circle cx="50" cy="104" r="3.6" fill="#f5efe0" stroke={INK} strokeWidth="1.2" />
          </>
        )}
      </g>
      <path
        d={kid ? 'M45 64H55V88Q50 93 45 88Z' : 'M41 66H59V82Q50 92 41 82Z'}
        fill={css(mix(skin, 0x3a1c14, 0.16))}
        stroke={INK}
        strokeWidth="1.4"
      />
      {look?.horns &&
        [-1, 1].map(q => (
          <path
            key={q}
            d={`M${50 + q * W * 0.55} ${top + 6}Q${50 + q * (W + 14)} ${top - 4} ${50 + q * (W + (look.horns === 'curl' ? 6 : 2))} ${top - (look.horns === 'stub' ? 6 : 20)}`}
            fill="none"
            stroke={INK}
            strokeWidth="7"
            strokeLinecap="round"
          />
        ))}
      {look?.horns &&
        [-1, 1].map(q => (
          <path
            key={q}
            d={`M${50 + q * W * 0.55} ${top + 6}Q${50 + q * (W + 14)} ${top - 4} ${50 + q * (W + (look.horns === 'curl' ? 6 : 2))} ${top - (look.horns === 'stub' ? 6 : 20)}`}
            fill="none"
            stroke="#d9caa6"
            strokeWidth="4"
            strokeLinecap="round"
          />
        ))}
      {!look || look.ear === 'round'
        ? [-1, 1].map(q => (
            <ellipse
              key={q}
              cx={50 + q * W}
              cy="50"
              rx="3.4"
              ry="5.2"
              fill={css(skin)}
              stroke={INK}
              strokeWidth="1.4"
            />
          ))
        : look.ear === 'none'
          ? null
          : [-1, 1].map(q => (
              <path
                key={q}
                d={`M${50 + q * (W - 2)} 44L${50 + q * (W + (look.ear === 'long' ? 22 : 10))} ${look.ear === 'long' ? 34 : 38}L${50 + q * (W - 1)} 56Z`}
                fill={css(skin)}
                stroke={INK}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            ))}
      {s.fem && (
        <g fill={crown} stroke={INK} strokeWidth=".8">
          <circle cx={50 - W} cy="58" r="2.2" />
          <circle cx={50 + W} cy="58" r="2.2" />
        </g>
      )}
      <path
        d={`M${50 - W} 44Q${50 - W} ${top} 50 ${top}T${50 + W} 44V54Q${50 + W - 1} ${60 + J * 0.4} ${50 + 7} ${54 + J}Q50 ${57 + J} ${50 - 7} ${54 + J}Q${50 - W + 1} ${60 + J * 0.4} ${50 - W} 54Z`}
        fill={css(skin)}
        stroke={INK}
        strokeWidth="1.8"
      />
      {beard && (
        <path
          d={`M${50 - W} 54Q${50 - W + 1} ${64 + J * 0.4} ${50 - 8} ${57 + J}Q50 ${62 + J + i(8) * 14} ${50 + 8} ${57 + J}Q${50 + W - 1} ${64 + J * 0.4} ${50 + W} 54Q${50 + W - 4} 62 57 62 50 58.5 43 62 ${50 - W + 4} 62 ${50 - W} 54Z`}
          fill={hair}
          stroke={INK}
          strokeWidth="1.3"
        />
      )}
      <path
        d={`M${50 - W - 1} 46Q${50 - W - 2} ${top - 4} 50 ${top - 4}T${50 + W + 1} 46Q${50 + W - 3} ${top + 13} ${50 + (h(10) - 0.3) * 14} ${top + 9 - old * 3}Q${50 - W + 3} ${top + 13} ${50 - W - 1} 46Z`}
        fill={hair}
        stroke={INK}
        strokeWidth="1.5"
      />
      {s.mad ? (
        <g fill="#fff" stroke={INK} strokeWidth="1.3">
          <circle cx={50 - eye} cy="49" r="4.4" />
          <circle cx={50 + eye} cy="48" r="3.2" />
          <circle cx={49 - eye} cy="50" r="1.2" fill={INK} />
          <circle cx={51.5 + eye} cy="47" r="1.2" fill={INK} />
        </g>
      ) : (
        <g>
          {[-1, 1].map(q => (
            <g key={q}>
              <ellipse
                cx={50 + q * eye}
                cy="49.5"
                rx={kid ? 3.9 : 3.3}
                ry={kid ? 3.7 : 2.5 - old * 0.7}
                fill="#fff"
                stroke={INK}
                strokeWidth=".9"
              />
              <circle cx={50 + q * eye} cy="49.5" r={kid ? 2.4 : 1.65} fill={INK} />
            </g>
          ))}
        </g>
      )}
      <g fill="none" stroke={hair} strokeWidth={bw} strokeLinecap="round">
        <path d={`M${50 - eye - 4} ${44.5 - br * 0.3}Q${50 - eye} ${42} ${50 - eye + 4} ${44 + br}`} />
        <path
          d={`M${50 + eye + 4} ${44.5 - br * 0.3}Q${50 + eye} ${s.mad ? 38 : 42} ${50 + eye - 4} ${44 + br}`}
        />
      </g>
      <g fill="none" stroke={line} strokeWidth="1.5" strokeLinecap="round">
        <path
          d={`M50 48Q${50 + hook} ${52 + nose * 0.4} ${51.5 + hook * 0.4} ${52 + nose}Q50 ${54 + nose} 47.5 ${52.5 + nose}`}
        />
        <path
          d={`M44.5 66Q50 ${66 + smile} 55.5 66`}
          stroke={s.fem ? '#a8424a' : line}
          strokeWidth={s.fem ? 2.2 : 1.7}
        />
        {look && (look.tusk > 0.2 || look.fang) && (
          <path
            d={
              look.tusk > 0.2
                ? `M43 66L45 ${66 - look.tusk * 6} 47 66ZM53 66L55 ${66 - look.tusk * 6} 57 66Z`
                : 'M46.500 66L47.500 70 48.500 66ZM51.500 66L52.500 70 53.500 66Z'
            }
            fill="#f7f2e4"
            stroke={INK}
            strokeWidth=".8"
          />
        )}
        {old > 0.45 && (
          <path
            d={`M${50 - eye - 4} 54.500Q${50 - eye} 57 ${50 - eye + 3} 55.500M${50 + eye + 4} 54.500Q${50 + eye} 57 ${50 + eye - 3} 55.500M43 ${top + 13}H57`}
            strokeWidth=".9"
          />
        )}
      </g>
      <g transform={`translate(50 ${top + 5})`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        {hat === 'kingdom' ? (
          <path
            d={`M${-W} 2 ${-W - 2}-13 ${-W / 2}-5 0-16 ${W / 2}-5 ${W + 2}-13 ${W} 2Q0-3 ${-W} 2Z`}
            fill={crown}
          />
        ) : hat === 'empire' ? (
          <>
            <path d={`M${-W} 0Q${-W - 3}-21 0-23T${W} 0Z`} fill={robe} />
            <path d={`M${-W} 2V-6Q0-11 ${W}-6V2Q0-3 ${-W} 2ZM-2-23H2V-8H-2Z`} fill={crown} />
            <circle cy="-25" r="3.2" fill="#a8324a" />
          </>
        ) : hat === 'theocracy' ? (
          <path d={`M${-W + 2} 2Q${-W}-14 0-28 ${W}-14 ${W - 2} 2Q0-3 ${-W + 2} 2Z`} fill="#f5efe0" />
        ) : hat === 'horde' ? (
          <>
            <path d={`M${-W + 2}-4 0-24 ${W - 2}-4Z`} fill={robe} />
            <path d={`M${-W - 2} 4V-5Q0-11 ${W + 2}-5V4Q0-2 ${-W - 2} 4Z`} fill="#8a6a48" />
          </>
        ) : hat === 'republic' || hat === 'city-state' ? (
          <g fill="#6f9152" strokeWidth=".9">
            {[-1, 1].flatMap(q =>
              [0, 1, 2, 3].map(k => (
                <ellipse
                  key={`${q}${k}`}
                  cx={q * (W - k * 4.6)}
                  cy={2 - k * 3.4}
                  rx="4.2"
                  ry="2"
                  transform={`rotate(${q * (-60 + k * 14)} ${q * (W - k * 4.6)} ${2 - k * 3.4})`}
                />
              )),
            )}
          </g>
        ) : hat === 'tribe' || hat === 'chiefdom' ? (
          <>
            <path d={`M${-W} 3V-3Q0-9 ${W}-3V3Q0-3 ${-W} 3Z`} fill={trim} />
            <circle cy="-5.5" r={hat === 'tribe' ? 3.6 : 5.4} fill={hat === 'tribe' ? '#8a6a48' : crown} />
            {hat === 'chiefdom' && <circle cy="-5.5" r="2" fill={robe} strokeWidth="1" />}
          </>
        ) : null}
      </g>
      {hat === 'theocracy' && (
        <path d={`M50 ${top - 16}V${top + 2}M45 ${top - 9}H55`} stroke={trim} strokeWidth="2.6" />
      )}
    </svg>
  );
}

/** A god as its worshippers carve it: a mask, the same on both sides, shaped by its temper and coloured with its colour. */
export function Mask({
  name,
  temper,
  color,
  size = 40,
  asleep = false,
}: {
  name: string;
  temper: string;
  color: number;
  size?: number;
  asleep?: boolean;
}) {
  const h = (k: number) => num(name, k + 40);
  const f = css(color);
  const deep = css(mix(color, 0x16313b, 0.5));
  const pale = css(mix(color, 0xffffff, 0.62));
  const W = 13 + h(1) * 3;
  const slant = temper === 'war' ? 3 : temper === 'shadow' ? -2.5 : (h(2) - 0.5) * 2;
  const both = (d: (q: number) => string, p: object, key: string) =>
    [1, -1].map(q => <path key={key + q} d={d(q)} {...p} />);
  const O = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: 'round' as const };
  return (
    <svg
      className="mask"
      width={size}
      height={size}
      viewBox="-30 -30 60 60"
      role="img"
      aria-label={`Mask of ${name}`}
      style={asleep ? { opacity: 0.35 } : undefined}
    >
      {temper === 'war' &&
        both(
          q => `M${q * 11}-10Q${q * 27}-10 ${q * 23}-30Q${q * 19}-19 ${q * 5}-18Z`,
          { fill: pale, ...O },
          'horn',
        )}
      {temper === 'harvest' &&
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => (
          <path
            key={k}
            d="M-3.5-17Q0-31 3.5-17Z"
            transform={`rotate(${(k - 4) * 25})`}
            fill={k & 1 ? pale : f}
            {...O}
          />
        ))}
      {temper === 'craft' && (
        <>
          <path d="M0-30Q9-20 0-13-9-20 0-30Z" fill="#f0c04a" {...O} />
          {both(q => `M${q * 13}-8L${q * 24}-14 ${q * 22}-2 ${q * 14} 2Z`, { fill: pale, ...O }, 'fin')}
        </>
      )}
      {temper === 'shadow' && (
        <path d="M-22 25Q-27-24 0-27T22 25L13 21 7 27 0 22-7 27-13 21Z" fill={deep} {...O} />
      )}
      <path
        d={`M${-W}-12Q0-${20 + h(3) * 4} ${W}-12Q${W + 3} 6 ${5 + h(4) * 4} 20Q0 ${25 + h(5) * 3} ${-5 - h(4) * 4} 20Q${-W - 3} 6 ${-W}-12Z`}
        fill={temper === 'shadow' ? pale : f}
        {...O}
      />
      {both(
        q =>
          asleep
            ? `M${q * 4}-2Q${q * 7} 1 ${q * 11}-2`
            : `M${q * 3.5} ${-1 + slant * 0.6}Q${q * 7} ${-8 - h(6) * 3} ${q * 12} ${-3 - slant}Q${q * 8} ${2 + h(7) * 2} ${q * 3.5} ${-1 + slant * 0.6}Z`,
        { fill: asleep ? 'none' : temper === 'shadow' ? deep : '#f5efe0', ...O, strokeWidth: 1.2 },
        'eye',
      )}
      {!asleep &&
        [1, -1].map(q => (
          <circle key={q} cx={q * 7.4} cy={-2.6} r="1.7" fill={temper === 'shadow' ? '#f0c04a' : INK} />
        ))}
      <path d="M-1.8-4L-3 7H3L1.8-4Z" fill={deep} />
      {h(8) < 0.6 &&
        both(
          q => `M${q * 5} 6L${q * 12} ${3 + h(9) * 4}`,
          { stroke: deep, strokeWidth: 1.6, fill: 'none' },
          'mark',
        )}
      {h(10) < 0.5 && <path d="M0-16L3.5-12 0-8-3.5-12Z" fill={pale} stroke={INK} strokeWidth="1" />}
      <path
        d={
          temper === 'war'
            ? 'M-7 12H7L5 17H-5ZM-3 12V17M0 12V17M3 12V17'
            : temper === 'harvest'
              ? 'M-7 11Q0 19 7 11Q0 14-7 11Z'
              : temper === 'craft'
                ? 'M-3.5 13A3.5 3 0 1 0 3.5 13 3.5 3 0 1 0-3.5 13Z'
                : 'M-5 14Q0 11 5 14'
        }
        fill={temper === 'shadow' ? 'none' : '#f5efe0'}
        stroke={INK}
        strokeWidth="1.2"
      />
    </svg>
  );
}
