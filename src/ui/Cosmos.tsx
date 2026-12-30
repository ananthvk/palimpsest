// Small drawings of the shape of the world, as people picture it or as it is. One entry for each picture.
import type { ReactNode } from 'react';
import type { PictureKey } from '../sim/thought/pictures';

/** The world itself, seen from the side: a little land, a few trees and the sea round it. */
const Land = ({ y = 92, r = 52 }: { y?: number; r?: number }) => (
  <g>
    <path d={`M${100 - r} ${y} q${r} 26 ${r * 2} 0z`} fill="#a98a5e" />
    <ellipse cx={100} cy={y} rx={r} ry={r * 0.24} fill="#5f9fb5" />
    <path
      d={`M${100 - r * 0.62} ${y} q${r * 0.2} -${r * 0.2} ${r * 0.6} -${r * 0.12} t${r * 0.62} ${r * 0.1} q-${r * 0.3} ${r * 0.16} -${r * 0.7} ${r * 0.12}z`}
      fill="#8fb06a"
    />
    <path
      d={`M${100 - 8} ${y - 5} l7 -13 l7 13z M${100 + 4} ${y - 4} l5 -9 l5 9z`}
      fill="#cfc3a8"
      stroke="#6d5f49"
    />
  </g>
);
const Sea = ({ y }: { y: number }) => (
  <path
    d={`M0 ${y} q12 -7 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V150 H0z`}
    fill="#3f7f98"
    opacity={0.85}
  />
);
const DRAWN: Record<PictureKey | 'ball', ReactNode> = {
  ball: (
    <>
      <circle cx={100} cy={76} r={50} fill="#5f9fb5" />
      <path
        d="M62 50 q18 -20 40 -10 q14 10 -4 20 q-22 6 -18 22 q-20 -2 -26 -14z M112 78 q22 -12 34 2 q-4 26 -26 34 q-14 -14 -8 -36z"
        fill="#8fb06a"
      />
      <path d="M100 26 a50 50 0 0 1 0 100 a66 66 0 0 0 0 -100" fill="#1d3440" opacity={0.28} />
    </>
  ),
  raft: (
    <>
      <Sea y={104} />
      <Land />
      <path d="M52 100 q48 24 96 0 l-6 12 q-42 16 -84 0z" fill="#7a5b38" />
    </>
  ),
  tent: (
    <>
      <path d="M100 14 Q62 62 34 98 H166 Q138 62 100 14z" fill="#33506b" />
      <path d="M100 14 L70 98 M100 14 L130 98" stroke="#5b7a95" fill="none" />
      <Land y={98} r={60} />
      <path d="M100 14 V94" stroke="#7a5b38" strokeWidth={3} />
      <circle cx={78} cy={60} r={1.6} fill="#fff" />
      <circle cx={122} cy={66} r={1.6} fill="#fff" />
      <circle cx={110} cy={44} r={1.6} fill="#fff" />
    </>
  ),
  bowl: (
    <>
      <path d="M36 72 q8 62 64 62 t64 -62z" fill="#a5673f" />
      <path d="M40 90 h120 M46 104 h108" stroke="#dca873" strokeDasharray="6 5" fill="none" />
      <Land y={74} r={64} />
    </>
  ),
  tree: (
    <>
      <path
        d="M92 150 q8 -40 4 -70 q-20 -18 -40 -22 M98 96 q20 -30 46 -34 M97 84 q0 -30 6 -50"
        stroke="#6b4c2f"
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx={104} cy={32} rx={20} ry={10} fill="#6f9a57" />
      <ellipse cx={150} cy={60} rx={20} ry={9} fill="#6f9a57" />
      <g transform="translate(-6 28) scale(.6)">
        <Land y={48} r={56} />
      </g>
    </>
  ),
  beast: (
    <>
      <path
        d="M34 128 q-14 -40 40 -42 h60 q34 4 34 26 q14 2 18 -8 q6 16 -14 22 q-4 10 -16 10 l-2 10 h-12 l-2 -10 h-62 l-2 10 h-12 l-2 -12 q-16 4 -28 -6z"
        fill="#5d6b58"
      />
      <circle cx={172} cy={112} r={2.4} fill="#f3e9c6" />
      <path d="M60 96 q10 -6 18 2 M92 94 q12 -6 22 2" stroke="#7f8f78" fill="none" />
      <Land y={76} r={54} />
    </>
  ),
  egg: (
    <>
      <ellipse cx={100} cy={76} rx={56} ry={66} fill="#efe6d0" stroke="#b9a988" strokeWidth={2} />
      <ellipse cx={100} cy={78} rx={46} ry={54} fill="#cfe0e4" />
      <Land y={88} r={38} />
    </>
  ),
  ring: (
    <>
      <path d="M22 60 a78 46 0 0 1 156 0" fill="#33506b" />
      <Land y={96} r={66} />
      <path
        d="M20 104 l16 -48 l14 44z M150 100 l16 -46 l16 50z M44 104 l10 -26 l10 26z M138 104 l8 -24 l10 24z"
        fill="#b8ac98"
        stroke="#6d5f49"
      />
    </>
  ),
  pillars: (
    <>
      <path d="M52 92 v58 M84 98 v52 M116 98 v52 M148 92 v58" stroke="#b8ac98" strokeWidth={11} />
      <Land y={86} r={60} />
    </>
  ),
  hand: (
    <>
      <path
        d="M40 74 q-8 -4 -8 8 q4 40 44 50 l0 18 h48 l0 -18 q40 -10 44 -50 q0 -12 -8 -8 q-6 24 -20 30 h-80 q-14 -6 -20 -30z"
        fill="#c69572"
        stroke="#8a5f42"
      />
      <Land y={88} r={52} />
    </>
  ),
  loom: (
    <>
      <path d="M34 26 v112 M166 26 v112 M28 34 h144 M28 130 h144" stroke="#6b4c2f" strokeWidth={6} />
      <path
        d="M50 36 v92 M64 36 v92 M78 36 v92 M92 36 v92 M106 36 v92 M120 36 v92 M134 36 v92 M148 36 v92"
        stroke="#d9cbb0"
      />
      <path d="M46 78 h108 v50 h-108z" fill="#8fb06a" />
      <path d="M46 96 q30 -14 54 2 t54 0 v14 q-28 12 -54 0 t-54 2z" fill="#5f9fb5" />
    </>
  ),
  stair: (
    <>
      <path d="M20 42 h58 v34 h54 v34 h50 v40 H20z" fill="#b8ac98" stroke="#6d5f49" />
      <g transform="translate(34 24) scale(.7)">
        <Land y={68} r={34} />
      </g>
      <path d="M138 110 h42" stroke="#dcecf2" strokeWidth={5} />
      <circle cx={48} cy={24} r={10} fill="#e0b040" />
    </>
  ),
  falling: (
    <>
      <g transform="rotate(-14 100 90)">
        <Land y={92} r={50} />
      </g>
      <path
        d="M60 18 v40 M86 8 v52 M118 14 v44 M142 24 v38"
        stroke="#8aa1ad"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </>
  ),
};
export function Cosmos({ of, label }: { of: PictureKey | 'ball'; label: string }) {
  return (
    <svg className="cosmos" viewBox="0 0 200 150" role="img" aria-label={label}>
      {DRAWN[of]}
    </svg>
  );
}
