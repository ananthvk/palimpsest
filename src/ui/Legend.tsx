// When a Pantheon game ends, its story is told back: turning points, habits, rivals. All of it is read off the record.
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { contest } from './god';
import { useEffect, useRef, useState } from 'react';
import { E, useEngine } from './engine';
import { Rich } from './Inspector';
import { Shares } from './Pantheon';
import { css } from '../render/paint';
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
import { PW, type PowerKey } from '../sim/powers';
import type { Pan } from '../sim/pantheon';

const STYLE: { ks: PowerKey[]; n: string; s: string }[] = [
  { ks: ['convert'], n: 'the Persuader', s: 'You won them one doubting village at a time' },
  { ks: ['prophet', 'settle'], n: 'the Wanderer', s: 'You went where no god had been, and spoke first' },
  {
    ks: ['anoint', 'hatred', 'holywar'],
    n: 'the Sword-Giver',
    s: 'You let conquerors carry your name, and did not ask how',
  },
  {
    ks: ['bless', 'heal', 'calm', 'peace', 'heir', 'marry'],
    n: 'the Gentle',
    s: 'You fed them, healed them and let them sleep',
  },
  {
    ks: ['schism', 'madden', 'smite', 'plague', 'drought', 'quake', 'volcano', 'meteor', 'discord', 'revolt'],
    n: 'the Terrible',
    s: 'They prayed to you the way people talk to a storm',
  },
  {
    ks: ['shrine', 'gold'],
    n: 'the Builder',
    s: 'You left stone and gold behind you, and both kept working',
  },
  { ks: ['inspire'], n: 'the Lamp', s: 'You whispered ideas, and let the ideas do the preaching' },
];
const pc = (x: number) => (x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`);
interface Beat {
  y: number;
  s: string;
  /** How much it belongs in the tale. */ v?: number;
}

/** The shape of the game, from the shares written down every ten years. */
function beats(pan: Pan): Beat[] {
  const h = pan.hist;
  const me = pan.gods[0];
  const y = (i: number) => pan.when - (pan.when % 10) - (h.length - 1 - i) * 10;
  const o: Beat[] = [];
  if (h.length < 8) return o;
  let up = 0;
  let ui = -1;
  let dn = 0;
  let di = -1;
  for (let i = 5; i < h.length; i++) {
    const d = h[i][0] - h[i - 5][0];
    if (d > up) {
      up = d;
      ui = i;
    }
    if (-d > dn) {
      dn = -d;
      di = i;
    }
  }
  if (up > 0.05) {
    o.push({
      y: y(ui - 5),
      s: `Your best half century begins. The faithful grow from ${pc(h[ui - 5][0])} to ${pc(h[ui][0])} of all people`,
    });
  }
  if (dn > 0.04) {
    o.push({
      y: y(di - 5),
      s: `The hard years begin. By ${y(di)} you have gone from ${pc(h[di - 5][0])} to ${pc(h[di][0])}`,
    });
  }
  let led = -1;
  h.forEach((r, i) => {
    const top = r.indexOf(Math.max(...r));
    if (i > 3 && top !== led) {
      if (led >= 0 && i + 4 < h.length && h.slice(i, i + 4).every(q => q.indexOf(Math.max(...q)) === top)) {
        o.push({
          y: y(i),
          s:
            top === 0
              ? `${me.name} becomes the most followed god in the world`
              : `${pan.gods[top].name} overtakes ${pan.gods[led].name}`,
        });
        led = top;
      } else if (led < 0) led = top;
    }
  });
  return o;
}
export function Legend() {
  const e = useEngine();
  const pan = contest(e.f);
  const over = !!pan && (pan.phase === 'won' || pan.phase === 'lost');
  const key = over ? `${e.save?.cfg.seed}|${pan.when}` : '';
  const [shut, setShut] = useState('');
  const [acts, setActs] = useState<{ y: number; k: string }[]>([]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!key) return;
    void E.getSave().then(s => setActs(s.acts.filter(a => a.k in PW)));
    box.current?.focus();
  }, [key]);
  if (!over || e.progress || e.legend === false || (shut === key && !e.legend)) return null;
  const close = () => {
    setShut(key);
    E.legend = undefined;
    E.bump();
  };
  const me = pan.gods[0];
  const n = new Map<PowerKey, number>();
  for (const a of acts) n.set(a.k as PowerKey, (n.get(a.k as PowerKey) ?? 0) + 1);
  const top = [...n].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const st = STYLE.map(s => ({ ...s, v: s.ks.reduce((t, k) => t + (n.get(k) ?? 0) * PW[k].cost, 0) })).sort(
    (a, b) => b.v - a.v,
  )[0];
  const named = acts.length > 5;
  const first = e.evs.find(x => x.k === 'god' && x.s.includes(`Word of ${me.name} spreads from`));
  const said = e.evs
    .filter(
      x =>
        x.k === 'god' &&
        (x.i >= 3 || x === first) &&
        !/ make a pact for /.test(x.s) &&
        x.y <= pan.when &&
        !/^\S+: |^Three in five|^The age of gods closes|speaks, and the/.test(x.s) &&
        !x.s.startsWith('The gods strike as one'),
    )
    .map(x => ({
      y: x.y,
      v: x === first ? 6 : x.s.includes(me.name) ? 5 : 3,
      s:
        x === first
          ? x.s.replace(/^[^.]+\./, 'You answer a prayer for the first time.')
          : x.s.replace(/\.? Until you fall below.*/, ''),
    }));
  const grand = e.evs
    .filter(
      x =>
        x.k === 'god' &&
        x.y <= pan.when &&
        x.s.startsWith(`${me.name}: `) &&
        /In one night the| calls for .* to fall|A star falls on|A mountain wakes/.test(x.s),
    )
    .map((x, i) => ({ y: x.y, v: 8 - i, s: x.s.slice(me.name.length + 2) }));
  const pacts = e.evs.filter(x => x.k === 'god' && x.y <= pan.when && / make a pact for /.test(x.s));
  const peace: Beat[] = pacts.length
    ? [
        {
          y: pacts[0].y,
          v: 4,
          s: pacts.length === 1 ? pacts[0].s : `${pacts[0].s}. It is the first of ${pacts.length}`,
        },
      ]
    : [];
  const born = e.evs.find(x => x.k === 'god' && x.s.startsWith(`${me.name} speaks`));
  const omens = e.evs.filter(x => x.k === 'god' && x.s.startsWith('The sky darkens') && x.y <= pan.when);
  const hits = omens.filter(o =>
    e.evs.some(x => x.k === 'god' && x.s.startsWith('The gods strike as one') && x.y > o.y && x.y < o.y + 30),
  ).length;
  const word =
    ['', 'once', 'twice', 'three times', 'four times', 'five times'][omens.length] ?? `${omens.length} times`;
  const all = [
    ...(born ? [{ y: born.y, s: born.s }] : []),
    ...[
      ...beats(pan).map(x => ({ ...x, v: 7 })),
      ...said,
      ...grand,
      ...peace,
      ...(omens.length
        ? [
            {
              y: omens[0].y,
              v: 8,
              s: `The league gathers to strike your realms. It tries ${word}, and ${hits === 0 ? (omens.length > 1 ? 'every time you turn it aside' : 'you turn it aside') : hits === omens.length ? 'every blow lands' : `${hits} of the blows land`}`,
            },
          ]
        : []),
    ].sort((a, b) => a.y - b.y),
  ];
  // Eleven lines at most, the ones that matter, and the same kind of thing is worth less each time.
  const seen = new Map<string, number>();
  const rank = (all as Beat[])
    .map((x, i) => {
      const k = x.s.replace(/\[\[[^\]]*\]\]|\d+|\b[A-Z]\S*/g, '').slice(0, 30);
      const c = seen.get(k) ?? 0;
      seen.set(k, c + 1);
      return { i, v: i === 0 && born ? 99 : (x.v ?? 3) - c * 1.5 };
    })
    .sort((a, b) => b.v - a.v || a.i - b.i)
    .slice(0, 11);
  const keep = new Set(rank.map(r => r.i));
  const tale = all.filter((_, i) => keep.has(i));
  const kin = pan.of
    .reduce((a, g, r) => {
      if (g === 1 && E.rels.get(r)) a.push(r);
      return a;
    }, [] as number[])
    .map(r => E.rels.get(r)!)
    .sort((a, b) => b.pop - a.pop);
  const champ = [...E.pols.values()].filter(p => pan.of[p.rel] === 1).sort((a, b) => b.peak - a.peak)[0];
  const rivals = pan.gods.slice(1).sort((a, b) => b.best - a.best);
  return (
    <div className="veil" onClick={close}>
      <div
        className="menu saga"
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-label="Your legend"
        onClick={x => x.stopPropagation()}
        onKeyDown={x => {
          if (x.key === 'Escape') close();
        }}
      >
        <h2>
          {me.name}
          {named ? `, ${st.n}` : ''}
        </h2>
        <p className="lead">
          {pan.phase === 'won'
            ? `In year ${pan.when} the other gods fall silent. ${pc(me.share)} of all people pray to you.`
            : `${pan.why}, in year ${pan.when}. At your height ${pc(me.best)} of all people prayed to you.`}
          {named ? ` ${st.s}.` : ''}
        </p>
        <Shares pan={pan} />
        <ol className="ev tale">
          {tale.map((b, i) => (
            <li key={i}>
              <time>{b.y}</time>
              <span>
                <Rich s={upper(b.s)} />.
              </span>
            </li>
          ))}
          <li>
            <time>{pan.when}</time>
            <span>The age of gods is over.</span>
          </li>
        </ol>
        <dl className="tally">
          <div>
            <dt>Miracles</dt>
            <dd>
              {me.deeds}
              {top.length
                ? `, most often ${top.map(([k, c]) => `${PW[k].name.toLowerCase()} (${c})`).join(', ')}`
                : ''}
            </dd>
          </div>
          <div>
            <dt>Prayers answered</dt>
            <dd>{pan.answered ?? 0}</dd>
          </div>
          {kin.length > 0 && (
            <div>
              <dt>Your words</dt>
              <dd>
                {kin.length === 1
                  ? 'Were kept whole, in one faith'
                  : `Were read ${kin.length} ways. The largest is ${kin[0].name}`}
              </dd>
            </div>
          )}
          {champ && (
            <div>
              <dt>Your champion</dt>
              <dd>
                {upper(champ.name)}, {champ.peak} provinces at its height
              </dd>
            </div>
          )}
          <div>
            <dt>Your rivals</dt>
            <dd>
              {rivals.map(g => (
                <span key={g.id} className="riv">
                  <i className="sw" style={{ background: css(g.color) }} />
                  {g.name}, {pc(g.best)} at best{g.fell ? `, forgotten in ${g.fell}` : ''}
                </span>
              ))}
            </dd>
          </div>
        </dl>
        <div className="rowbtn">
          <button
            className="strong"
            onClick={() => {
              close();
              E.start(
                {
                  ...E.save!,
                  acts: [],
                  pick: undefined,
                  year: 0,
                  cfg: { ...E.save!.cfg, seed: Math.floor(Math.random() * 1e6) },
                },
                'play',
              );
            }}
          >
            {SAY.newWorld}
          </button>
          <button
            onClick={() => {
              close();
              E.start({ ...E.save!, acts: [], pick: undefined, year: 0 }, 'play');
            }}
          >
            {PAGE.tryAgain}
          </button>
          <button onClick={close}>{PAGE.keepWatching}</button>
        </div>
      </div>
    </div>
  );
}
