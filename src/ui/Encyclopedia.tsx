// The encyclopedia of a world. Every picture is drawn on the spot from the record the simulation uses.
import { RULES } from '../sim/rules/list';
import { PAGE, lifeSpan } from '../words/pages';
import { SAY } from '../words/screen';
import { contest } from './god';
import { Kindred } from './Kindred';
import { figure } from '../render/figure';
import { lookOf } from '../game/ways/look';
import { plainWear } from '../game/ways/wear';
import { isStrange, hasMana } from '../sim/nature';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TABS } from './extra';
import './css/shelves.css';
import { Plate } from './Plate';
import { show } from './Inspector';
import { E, CLOSE, useEngine } from './engine';
import { nature } from '../game/nature';
import { beast, globe, matter, person, plant } from '../render/life';
import { drawWork } from '../render/works';
import { drawBeyond } from '../render/beyond';
import { hash } from '../sim/rng';
import type { Home } from '../sim/late';
import { PLACE } from '../sim/deeptime';
import { BIOMES } from '../sim/kinds';
import type { CityV } from '../protocol';
import type { Beast, Folk, Matter, Plant } from '../sim/life';
import { natureKey, type Nature } from '../sim/nature';

type Tab =
  | 'world'
  | 'beasts'
  | 'plants'
  | 'monsters'
  | 'matter'
  | 'folk'
  | 'works'
  | 'beyond'
  | 'time'
  | (string & {});
type G = CanvasRenderingContext2D;
const places = (b: number[]) => {
  const a = b.map(q => PLACE[q]);
  const s = a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0];
  return s[0].toUpperCase() + s.slice(1);
};
const metres = (x: number) =>
  x < 0.1
    ? `${Math.max(1, Math.round(x * 1000))} mm`
    : x < 1
      ? `${Math.round(x * 100)} cm`
      : `${x.toFixed(x < 10 ? 1 : 0)} m`;
const DIET = {
  plants: 'Eats plants',
  meat: 'Eats meat',
  anything: 'Eats anything',
  drift: 'Strains its food from the water',
};
const USE: Record<string, string> = {
  grain: 'Food for whole peoples',
  fruit: 'Fruit',
  timber: 'Timber',
  spice: 'A spice',
  dye: 'A dye',
  drink: 'A drink',
  medicine: 'A medicine',
  mana: 'Holds mana',
};
const word = (v: number, a: string[]) => a[Math.min(a.length - 1, Math.floor(v * a.length))];
const limbs = (n: Nature, f: Folk) => (f.beast < 0 ? 4 : n.beasts[f.beast].body.legs || 4);
/** Where on this map something can live. */
function Range({ biomes }: { biomes: number[] }) {
  const m = E.m!;
  return (
    <Plate
      id={`r${biomes.join()}`}
      w={m.w}
      h={m.h}
      label={PAGE.whereItLives}
      draw={g => {
        const c = document.createElement('canvas');
        c.width = m.w;
        c.height = m.h;
        const q = c.getContext('2d')!;
        const im = q.createImageData(m.w, m.h);
        for (let i = 0; i < m.n; i++) {
          const on = biomes.includes(m.biome[i]);
          const [r, a, b] = on
            ? m.land[i]
              ? [168, 50, 74]
              : [43, 111, 115]
            : m.land[i]
              ? [225, 234, 230]
              : [186, 208, 211];
          im.data.set([r, a, b, 255], i * 4);
        }
        q.putImageData(im, 0, 0);
        g.imageSmoothingEnabled = false;
        g.drawImage(c, 0, 0);
      }}
    />
  );
}
function Card({
  k,
  name,
  sub,
  draw,
  open,
  on,
}: {
  k: string;
  name: string;
  sub: string;
  draw: (g: G) => void;
  open: () => void;
  on: boolean;
}) {
  const known = E.pages.has(k);
  return (
    <button
      className={`plate ${known ? '' : 'blank'} ${on ? 'on' : ''}`}
      onClick={open}
      disabled={!known}
      aria-pressed={on}
    >
      <Plate
        id={`${E.m!.cfg.seed}${E.m!.cfg.nature ?? ''}${k}`}
        w={230}
        h={160}
        label={name}
        dim={!known}
        draw={draw}
      />
      <b>{known ? name : 'Not yet met'}</b>
      <span>{sub}</span>
    </button>
  );
}
const Facts = ({ a }: { a: [string, string | false | undefined][] }) => (
  <dl className="traits">
    {a
      .filter(x => x[1])
      .map(([t, d]) => (
        <div key={t}>
          <dt>{t}</dt>
          <dd>{d}</dd>
        </div>
      ))}
  </dl>
);

function BeastPage({ x, n }: { x: Beast; n: Nature }) {
  const f = n.folk[0];
  const kin = n.beasts
    .filter(q => q.parent === x.parent && x.parent >= 0 && q.id !== x.id && !q.died)
    .slice(0, 3);
  const up: Beast[] = [];
  for (let q = n.beasts[x.parent]; q && up.length < 6; q = n.beasts[q.parent]) up.push(q);
  const lairs = (E.f?.lairs ?? []).filter(q => q.beast === x.id);
  return (
    <article className="entry">
      <Plate
        id={`big${n.world}${x.id}`}
        w={460}
        h={300}
        label={x.name}
        draw={g => {
          const big = x.size > f.tall * 0.4 && x.size < 16;
          const k = big ? Math.min(1, x.size / 1.4) : 1;
          const at = beast(g, x, big ? 380 : 460, 300, k * 0.92);
          if (big) {
            const h = (at.unit * f.tall * Math.max(1, x.size)) / Math.max(1, x.size);
            if (h > 14 && h < 290) {
              g.save();
              g.globalAlpha = 0.8;
              g.translate(400 - h * 0.35, at.foot + 12 - h * 1.13);
              person(g, f, limbs(n, f), h * 0.7, h * 1.13, x.id);
              g.restore();
            }
          }
        }}
      />
      <h3>{x.name}</h3>
      {x.ways.map(w => (
        <p key={w}>{w}.</p>
      ))}
      <Facts
        a={[
          ['Length', metres(x.size)],
          ['Food', DIET[x.diet]],
          ['Company', word(x.herd, ['Lives alone', 'Small families', 'Herds', 'Great herds'])],
          ['Temper', word(x.temper, ['Shy', 'Calm', 'Quick to anger', 'Savage'])],
          ['Wits', word(x.wits, ['Dim', 'Knows its business', 'Clever', 'Very clever'])],
          [
            'Tamed',
            x.monster || x.sea
              ? false
              : x.ride
                ? 'Yes, and ridden'
                : x.tame > 0.6
                  ? 'Easily'
                  : x.tame > 0.35
                    ? 'With patience'
                    : 'No',
          ],
          ['Lives', `About ${x.life} ${x.life === 1 ? 'year' : 'years'}`],
          [PAGE.foundIn, places(x.biomes)],
        ]}
      />
      {x.monster && (
        <>
          <h4>Lairs</h4>
          {lairs.length ? (
            <ul className="lairs">
              {lairs.map(q => (
                <li key={q.id}>
                  <button
                    onClick={() => {
                      close();
                      show({ kind: 'beast', id: q.id });
                    }}
                  >
                    {q.name}
                  </button>{' '}
                  {q.gone
                    ? q.by
                      ? `killed in year ${q.gone} by ${q.by}, after ${q.raids} ${q.raids === 1 ? 'raid' : 'raids'}`
                      : `last seen in year ${q.gone}`
                    : `since year ${q.since}. ${q.raids ? `${q.raids} ${q.raids === 1 ? 'raid' : 'raids'} so far${q.tried ? `, and ${q.tried} failed ${q.tried === 1 ? 'hunt' : 'hunts'}` : ''}` : 'No raids yet'}`}
                </li>
              ))}
            </ul>
          ) : (
            <p>None has settled in this world yet.</p>
          )}
        </>
      )}
      {up.length > 0 && (
        <>
          <h4>Where it came from</h4>
          <p>
            It parted from the {up[0].name} {(60 - x.born) * 10} million years ago.
            {up.length > 1
              ? ` Before that its line runs back through the ${up
                  .slice(1)
                  .map(q => q.name)
                  .join(', the ')}.`
              : ''}
            {kin.length
              ? ` Its nearest living relatives are the ${kin.map(q => q.name).join(', the ')}.`
              : ''}
          </p>
        </>
      )}
      <h4>{PAGE.whereItLives}</h4>
      <Range biomes={x.biomes} />
    </article>
  );
}
let close = () => {};
const PlantPage = ({ p }: { p: Plant }) => (
  <article className="entry">
    <Plate id={`bp${p.seed}`} w={460} h={330} label={p.name} draw={g => plant(g, p, 460, 330)} />
    <h3>{p.name}</h3>
    {p.ways.map(w => (
      <p key={w}>{w}.</p>
    ))}
    <Facts
      a={[
        ['Height', metres(p.height)],
        ['Use', USE[p.use]],
        [
          'Yield',
          p.use === 'grain' || p.use === 'fruit' ? word(p.gives / 1.5, ['Poor', 'Fair', 'Rich']) : false,
        ],
        ['Grows in', places(p.biomes)],
      ]}
    />
    <button
      onClick={() => {
        E.select({ kind: 'plant', id: p.id });
        close();
      }}
    >
      What each part does
    </button>
    <h4>Where it grows</h4>
    <Range biomes={p.biomes} />
  </article>
);
function MatterPage({ q, n }: { q: Matter; n: Nature }) {
  const m = E.m!;
  const cells = m.landCells.filter(i => E.f!.live.res[i] === q.role);
  const role: Record<number, string> = {
    1: 'The first metal anyone works here',
    2: 'The metal that arms the many',
    3: 'Coins and crowns',
    4: 'Coins, for those without the other kind',
    6: 'Keeps food, and pays soldiers',
    9: n.mana ? 'Feeds every spell' : 'Worn by those who have enough already',
    10: 'Temples and palaces',
    13: 'Feeds the engines',
    14: 'Feeds the later engines',
    16: 'What the atom is split from',
    17: 'What thinking machines are made of',
  };
  return (
    <article className="entry">
      <Plate id={`bm${n.world}${q.role}`} w={460} h={300} label={q.name} draw={g => matter(g, q, 460, 300)} />
      <h3>{q.name}</h3>
      {q.ways.map(w => (
        <p key={w}>{w}.</p>
      ))}
      <Facts
        a={[
          ['Use', role[q.role]],
          ['Hardness', q.sides ? `${q.hard.toFixed(1)} of 10` : false],
          ['Melts at', q.kind === 'metal' || q.kind === 'salt' ? `${q.heat} degrees` : false],
          [PAGE.foundIn, `${cells.length} ${cells.length === 1 ? 'place' : 'places'} on this map`],
        ]}
      />
      <h4>{PAGE.whereItLies}</h4>
      <Plate
        id={`rm${n.world}${q.role}`}
        w={m.w * 2}
        h={m.h * 2}
        label={PAGE.whereItLies}
        draw={g => {
          for (let i = 0; i < m.n; i++) {
            g.fillStyle = m.land[i] ? '#e1eae6' : '#bad0d3';
            g.fillRect((i % m.w) * 2, Math.floor(i / m.w) * 2, 2, 2);
          }
          g.fillStyle = '#a8324a';
          for (const i of cells) {
            g.beginPath();
            g.arc(m.sx[i] * 2, m.sy[i] * 2, 3, 0, 7);
            g.fill();
          }
        }}
      />
    </article>
  );
}
const TRAIT = [
  ['warlike', 'gentle'],
  ['devout', 'doubtful'],
  ['welcoming', 'wary of strangers'],
  ['orderly', 'unruly'],
  ['inventive', 'set in their ways'],
  ['at home at sea', 'afraid of the sea'],
];
function FolkPage({ f, k, n }: { f: Folk; k: number; n: Nature }) {
  const culs = (E.f?.culs ?? []).filter(c => !c.died && (c.kind ?? 0) === k);
  const pop = culs.reduce((a, c) => a + c.pop, 0);
  const all = (E.f?.culs ?? []).filter(c => !c.died).reduce((a, c) => a + c.pop, 0);
  const lean = f.tr
    .map((v, i) => [Math.abs(v), v > 0 ? TRAIT[i][0] : TRAIT[i][1]] as const)
    .filter(x => x[0] > 0.04)
    .sort((a, b) => b[0] - a[0])
    .map(x => x[1])
    .slice(0, 3);
  return (
    <article className="entry">
      <Plate
        id={`bf${n.world}${k}`}
        w={460}
        h={250}
        label={f.many}
        draw={g => {
          for (let i = 0; i < 4; i++) {
            g.save();
            g.translate(i * 109 + 4, 0);
            if (f.race) {
              figure(
                g,
                {
                  look: lookOf(f),
                  tall: f.tall,
                  fem: i % 2 > 0,
                  seed: k * 97 + i * 13 + 1,
                  outfit: plainWear(i),
                },
                60,
                236,
                190,
              );
            } else {
              person(
                g,
                f,
                limbs(n, f),
                120,
                250,
                k * 97 + i * 13,
                [0x2b6f73, 0xa8324a, 0xd9a322, 0x5d6fa8][i],
              );
            }
            g.restore();
          }
        }}
      />
      <h3>{f.many[0].toUpperCase() + f.many.slice(1)}</h3>
      {f.ways.map(w => (
        <p key={w}>{w}.</p>
      ))}
      {lean.length > 0 && (
        <p>
          More often than not{' '}
          {lean.length > 1 ? `${lean.slice(0, -1).join(', ')} and ${lean[lean.length - 1]}` : lean[0]}, though
          each people has its own mind.
        </p>
      )}
      <Facts
        a={[
          ['Height', metres(f.tall)],
          ['A long life', `${Math.round(75 * f.life)} years`],
          ['At home in', f.fit.length ? places(f.fit.slice(0, 4)) : 'Anywhere, given a coat'],
          [
            'Now',
            `${(pop / 1000).toFixed(pop < 9500 ? 1 : 0)} million in ${culs.length} ${culs.length === 1 ? 'people' : 'peoples'}`,
          ],
          ['Share', all && n.folk.length > 1 ? `${Math.round((100 * pop) / all)} in every 100 minds` : false],
        ]}
      />
      <Kindred k={k} />
      {f.beast >= 0 && (
        <button onClick={() => pickBeast(f.beast)}>See what they were before they had names</button>
      )}
    </article>
  );
}
let pickBeast: (id: number) => void = () => {};
/** What each kind of great work does, as the simulation has it. */
const DOES: Record<string, string> = {
  temple: 'It wins the country around it over to its faith, a little each year',
  learning: 'New ideas come sooner to the city that keeps it',
  garden: 'People who live near it are harder to anger',
  harbour: 'Trade comes to it, and the whole realm earns by it',
  glory: 'It makes whoever rules here look as if they should',
};
type Made = { q: CityV['wonders'][0]; c: CityV; id: string };
const workOf = (x: Made) => {
  let h = E.m!.cfg.seed | 0;
  for (const k of x.id) h = Math.imul(h ^ k.charCodeAt(0), 16777619);
  const o = E.layers()?.own[x.c.cell];
  const col = (x.q.rel ? E.rels.get(x.q.rel)?.color : o ? E.pols.get(o)?.color : 0) || 0x2b6f73;
  return {
    seed: h,
    name: x.q.name,
    gone: !!x.q.gone,
    sea: !!E.m!.coast[x.c.cell],
    flag: `#${col.toString(16).padStart(6, '0')}`,
  };
};
function WorkPage({ x }: { x: Made }) {
  const y = E.f!.year;
  const { q, c } = x;
  const r = q.rel ? E.rels.get(q.rel) : null;
  const age = (q.gone || y) - q.y;
  return (
    <article className="entry">
      <Plate
        id={`bw${x.id}${q.gone}`}
        w={460}
        h={330}
        label={q.name}
        draw={g => drawWork(g, 460, 330, workOf(x))}
      />
      <h3>The {q.name}</h3>
      <p>
        {q.gone
          ? `It stood for ${age} ${age === 1 ? 'year' : 'years'}. In year ${q.gone} it was ${q.fate}.`
          : `It has stood for ${age} ${age === 1 ? 'year' : 'years'}.`}
      </p>
      {!q.gone && <p>{DOES[q.kind]}.</p>}
      <Facts
        a={[
          ['Raised', `Year ${q.y}`],
          ['City', c.dead ? `${c.name}, abandoned in year ${c.dead}` : c.name],
          [q.gone ? 'Last faith' : 'Faith', r?.name],
        ]}
      />
      <button
        onClick={() => {
          E.go(c.cell, CLOSE.town);
          close();
        }}
      >
        Show it on the map
      </button>
    </article>
  );
}
const KIND = [
  'A mild world with land and sea',
  'A world of water, with islands',
  'A dry world',
  'A world of ice',
];
/** Where the arks went, and what has been heard since. */
function Beyond({ homes, y }: { homes: Home[]; y: number }) {
  const people = (n: number) =>
    n > 999
      ? `${n > 9999 ? Math.round(n / 1000) : (n / 1000).toFixed(1)} million`
      : `${Math.max(1, Math.round(n))},000`;
  const here = homes.filter(h => h.state > 0);
  const out = homes.filter(h => h.state === 0);
  const lost = homes.filter(h => h.state < 0);
  return (
    <>
      <p>
        {homes.length === 1 ? 'One ark has left this world.' : `${homes.length} arks have left this world.`}{' '}
        {here.length
          ? `${here.length === homes.length ? (here.length === 1 ? 'It' : 'All of them') : here.length} found somewhere to land.`
          : 'None has landed yet.'}
      </p>
      <div className="beyond">
        {here.map(h => (
          <article key={h.left}>
            <Plate
              id={`y${h.name}${h.left}${Math.floor(Math.log2(h.n))}`}
              w={230}
              h={160}
              label={h.name}
              draw={g =>
                drawBeyond(g, 230, 160, {
                  seed: hash(h.left, h.name.length, h.kind),
                  kind: h.kind,
                  n: h.n,
                  ring: hash(h.left, 5) % 4 === 0,
                })
              }
            />
            <div>
              <h3>{h.name}</h3>
              <p>
                {KIND[h.kind]}, settled by the {h.from} in year {h.land}. {people(h.n)} people live there.
              </p>
              <p>
                {h.free
                  ? `It has answered to no one since year ${h.free}.`
                  : 'It still takes orders from here, or says so.'}{' '}
                {h.open
                  ? `A door has joined it to this world since year ${h.open}.`
                  : h.shut
                    ? `It shut its door on our wars in year ${h.shut}.`
                    : 'No door leads there, so news takes years.'}
              </p>
            </div>
          </article>
        ))}
      </div>
      {out.length > 0 && (
        <>
          <h4>On the way</h4>
          <ul>
            {out.map(h => (
              <li key={h.left}>
                An ark of the {h.from} left in year {h.left} with {people(h.n)} people.{' '}
                {y - h.left < 1 ? 'It has just gone' : `It has been gone ${y - h.left} years`}.
              </li>
            ))}
          </ul>
        </>
      )}
      {lost.length > 0 && (
        <>
          <h4>Never heard from</h4>
          <ul>
            {lost.map(h => (
              <li key={h.left}>
                The ark of the {h.from} that left in year {h.left}.
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
/** The tree of life, left to right, 600 million years. Lines that stop, stopped. */
function Tree({ n }: { n: Nature }) {
  const rows = useMemo(() => {
    const kids = new Map<number, Beast[]>();
    for (const x of n.beasts) if (!x.monster) kids.set(x.parent, [...(kids.get(x.parent) ?? []), x]);
    const o: Beast[] = [];
    const go = (x: Beast) => {
      o.push(x);
      (kids.get(x.id) ?? []).sort((a, b) => b.born - a.born).forEach(go);
    };
    (kids.get(-1) ?? []).forEach(go);
    return o;
  }, [n]);
  const W = 640;
  const R = 7;
  const y = new Map(rows.map((x, i) => [x.id, i * R + 24]));
  const X = (e: number) => 8 + (e / 60) * (W - 130);
  return (
    <div className="tree">
      <svg viewBox={`0 0 ${W} ${rows.length * R + 34}`} role="img" aria-label={PAGE.treeOfLife}>
        {[0, 10, 20, 30, 40, 50, 60].map(e => (
          <g key={e}>
            <path d={`M${X(e)} 14V${rows.length * R + 28}`} stroke="#cdd9d5" />
            <text x={X(e)} y="10" textAnchor="middle" fontSize="9" fill="#48626a">
              {e === 60 ? 'now' : `${600 - e * 10}`}
            </text>
          </g>
        ))}
        {rows.map(x => {
          const end = x.died || 60;
          const c = `#${x.body.c1.toString(16).padStart(6, '0')}`;
          const yy = y.get(x.id)!;
          const py = y.get(x.parent);
          return (
            <g key={x.id}>
              {py !== undefined && <path d={`M${X(x.born)} ${py}V${yy}`} stroke="#8aa19f" strokeWidth=".8" />}
              <path
                d={`M${X(x.born)} ${yy}H${X(end)}`}
                stroke={x.folk !== undefined ? '#a8324a' : c}
                strokeWidth={x.died ? 1.6 : 3}
              />
              {!x.died && (
                <text
                  x={X(60) + 5}
                  y={yy + 3}
                  fontSize="7.5"
                  fontWeight={x.folk !== undefined ? 700 : 400}
                  fill="#16313b"
                  onClick={() =>
                    x.folk === undefined && E.pages.has(`b${x.id}`) ? pickBeast(x.id) : undefined
                  }
                  style={{ cursor: 'pointer' }}
                >
                  {E.pages.has(`b${x.id}`) || x.folk !== undefined ? x.name : '?'}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
/** The headings the pages are filed under. A page not named here goes under a heading of its own, at the end. */
const GROUPS: [string, Tab[]][] = [
  ['Land and life', ['fiction', 'world', 'beasts', 'plants', 'monsters', 'matter', 'woes', 'time', 'beyond']],
  ['People', ['folk', 'classes', 'journeys', 'games', 'scripts', 'learning', 'questions']],
  ['Things made', ['works', 'building', 'art', 'relics', 'metals', 'medicine', 'energy', 'waste', 'minds']],
  ['Power and money', ['wars', 'alliances', 'cases', 'outlaws', 'money', 'traders']],
  ['Belief', ['gods', 'sky', 'dead', 'magic']],
];
type Page = [key: Tab, name: string];
/** The pages there are, under their headings, without empty ones. */
function filed(tabs: Page[]): [string, Page[]][] {
  const known = GROUPS.flatMap(g => g[1]);
  const rest = tabs.map(t => t[0]).filter(k => !known.includes(k));
  return [...GROUPS, ['More', rest] as [string, Tab[]]]
    .map(([name, keys]) => [name, tabs.filter(t => keys.includes(t[0]))] as [string, Page[]])
    .filter(([, here]) => here.length);
}
/** On a wide screen: the headings, and below them the pages of the one that is open. */
function TabRows({ tabs, tab, go }: { tabs: Page[]; tab: Tab; go: (t: Tab) => void }) {
  const groups = filed(tabs);
  const open = groups.find(([, here]) => here.some(t => t[0] === tab)) ?? groups[0];
  return (
    <nav className="shelves" aria-label="Pages">
      <div className="rowbtn">
        {groups.map(([name, here]) => (
          <button
            key={name}
            aria-pressed={name === open[0]}
            onClick={() => name !== open[0] && go(here[0][0])}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="pages">
        {open[1].map(([k, name]) => (
          <button key={k} aria-current={k === tab ? 'page' : undefined} onClick={() => go(k)}>
            {name}
          </button>
        ))}
      </div>
    </nav>
  );
}
/** Two dozen buttons fill a phone, so there the pages are one grouped list. */
function TabPicker({ tabs, tab, go }: { tabs: Page[]; tab: Tab; go: (t: Tab) => void }) {
  return (
    <label className="tabpick">
      Page
      <select value={tab} onChange={x => go(x.target.value as Tab)}>
        {filed(tabs).map(([name, here]) => (
          <optgroup key={name} label={name}>
            {here.map(([k, t]) => (
              <option key={k} value={k}>
                {t}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
export default function Encyclopedia({ close: shut }: { close: () => void }) {
  useEngine();
  const m = E.m!;
  const n = useMemo(() => nature(m), [m]);
  const [tab, setTab] = useState<Tab>('world');
  const [pick, setPick] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [have, of] = E.pages.count(n);
  close = shut;
  useEffect(() => {
    E.run(0);
    box.current?.focus();
  }, []);
  // Whoever follows a link out of the book wants to see where it leads.
  const came = useRef(E.sel);
  useEffect(() => {
    if (E.sel !== came.current) shut();
  }, [E.sel]);
  const go = (t: Tab, p: number | null = null) => {
    setTab(t);
    setPick(p);
    // A new tab starts at its top. A picked entry is brought into view.
    if (p === null) box.current?.scrollTo(0, 0);
    else box.current?.querySelector('.entry, .plates')?.scrollIntoView({ block: 'nearest' });
  };
  pickBeast = id => go(n.beasts[id].monster ? 'monsters' : 'beasts', id);
  const live = n.beasts.filter(x => !x.died && !x.monster && (x.folk === undefined || x.id === pick));
  const mons = n.beasts.filter(x => x.monster);
  const tabs: [Tab, string][] = [
    ['world', 'The world'],
    ['beasts', 'Beasts'],
    ['plants', 'Plants'],
    ...(mons.length ? [['monsters', 'Monsters'] as [Tab, string]] : []),
    ['matter', 'Metals and stones'],
    ['folk', n.folk.length > 1 ? 'Kinds of people' : 'People'],
    ['works', RULES.wonders.name],
    ...(E.f?.homes?.length ? [['beyond', 'Other worlds'] as [Tab, string]] : []),
    ...(n.story.length ? [['time', 'Deep time'] as [Tab, string]] : []),
    ...TABS.filter(t => !t.when || t.when()).map(t => [t.key, t.name] as [Tab, string]),
  ];
  const made: Made[] =
    tab === 'works'
      ? (E.f?.cities ?? [])
          .flatMap(c => c.wonders.map(q => ({ q, c, id: `${c.id}|${q.y}|${q.name}` })))
          .sort((a, b) => a.q.y - b.q.y)
      : [];
  const up = made.filter(x => !x.q.gone).length;
  const land = new Array(14).fill(0);
  for (const i of m.landCells) land[m.biome[i]]++;
  const list = tab === 'beasts' ? live : tab === 'monsters' ? mons : null;
  const xb = list?.find(x => x.id === pick);
  const xp = tab === 'plants' ? n.plants.find(p => p.id === pick) : null;
  const xm = tab === 'matter' ? n.matter.find(q => q.role === pick) : null;
  const xf = tab === 'folk' ? n.folk[pick ?? 0] : null;
  return (
    <div className="veil" onClick={shut}>
      <div
        className="menu book ency"
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-label={SAY.encyclopedia}
        onClick={x => x.stopPropagation()}
      >
        <header>
          <h2>{tab === 'world' ? SAY.encyclopedia : tabs.find(t => t[0] === tab)![1]}</h2>
          <button onClick={shut}>{SAY.close}</button>
        </header>
        <TabPicker tabs={tabs} tab={tab} go={go} />
        <TabRows tabs={tabs} tab={tab} go={go} />
        {!E.pages.all && (
          <p className="found">
            {have} of {of} pages written. A page is written when{' '}
            {contest(E.f) ? 'your worshippers live' : 'people who know enough to write live'} where the thing
            is found.
          </p>
        )}
        {tab === 'world' && (
          <div className="worldpage">
            <Plate
              id={`globe${natureKey(m.cfg)}`}
              w={640}
              h={250}
              label={`${n.world} from far away`}
              draw={g => globe(g, m, n, 640, 250, 0.46)}
            />
            <h3>{n.world}</h3>
            <p>
              {isStrange(n.kind)
                ? `A world of ${n.pull < 0.85 ? 'light steps' : n.pull > 1.2 ? 'heavy steps' : 'ordinary weight'} under ${n.suns > 1 ? `two suns, the greater one ${n.star.word}` : `a ${n.star.word} sun called ${n.star.name}`}. Its leaves are the colour that light leaves them.`
                : hasMana(n.kind)
                  ? `Much like the world you know, except that the ground hums in places. Where the violet lines run, there is mana.`
                  : m.cfg.real
                    ? 'The one you know, and the people you know. Only what they do is new.'
                    : m.cfg.make
                      ? 'Close to the one you know, with some of its numbers changed. The people are new.'
                      : 'The one you know. Only the people are new.'}
            </p>
            <Facts
              a={[
                ['Year', `${n.year} days`],
                ['Day', `${n.day} hours`],
                [
                  'Pull',
                  n.pull === 1 ? 'What you are used to' : `${n.pull.toFixed(2)} of what you are used to`,
                ],
                [
                  'Seasons',
                  n.tilt < 6 ? 'None to speak of' : n.tilt < 20 ? 'Mild' : n.tilt < 31 ? 'Marked' : 'Violent',
                ],
                ['Moons', n.moons.length ? n.moons.map(x => x.name).join(', ') : 'None'],
                ['Mana', n.mana ? (n.mana > 1 ? 'Strong' : 'Present') : false],
                ['Ridden', n.mount ? n.mount.name : 'Nothing here will carry a person'],
                [
                  'Eaten',
                  n.plants
                    .filter(p => p.use === 'grain')
                    .map(p => p.name)
                    .join(', ') || 'Whatever can be found',
                ],
              ]}
            />
            <h4>Lands</h4>
            <ul className="lands">
              {land
                .map((c, b) => ({ c, b }))
                .filter(x => x.c)
                .sort((a, b) => b.c - a.c)
                .map(({ c, b }) => (
                  <li key={b}>
                    <span>{BIOMES[b]}</span>
                    <i>
                      <s style={{ width: `${(100 * c) / Math.max(...land)}%` }} />
                    </i>
                    <em>{Math.max(1, Math.round((100 * c) / m.landCells.length))}%</em>
                  </li>
                ))}
            </ul>
          </div>
        )}
        {(list || tab === 'plants' || tab === 'matter') && (
          <div className={`shelf ${xb || xp || xm ? 'open' : ''}`}>
            <div className="plates">
              {list?.map(x => (
                <Card
                  key={x.id}
                  k={`b${x.id}`}
                  name={x.name}
                  sub={`In ${PLACE[x.biomes[0]]}`}
                  on={pick === x.id}
                  open={() => setPick(pick === x.id ? null : x.id)}
                  draw={g => beast(g, x, 230, 160)}
                />
              ))}
              {tab === 'plants' &&
                n.plants.map(p => (
                  <Card
                    key={p.id}
                    k={`p${p.id}`}
                    name={p.name}
                    sub={`In ${PLACE[p.biomes[0]]}`}
                    on={pick === p.id}
                    open={() => setPick(pick === p.id ? null : p.id)}
                    draw={g => plant(g, p, 230, 160)}
                  />
                ))}
              {tab === 'matter' &&
                n.matter
                  .filter(q => !E.f?.nameless.includes(q.role))
                  .map(q => (
                    <Card
                      key={q.role}
                      k={`m${q.role}`}
                      name={q.name}
                      sub={
                        q.kind === 'gem'
                          ? 'A gem'
                          : q.kind === 'metal'
                            ? 'A metal'
                            : q.kind === 'fuel'
                              ? 'It burns'
                              : q.kind === 'salt'
                                ? 'A salt'
                                : 'A building stone'
                      }
                      on={pick === q.role}
                      open={() => setPick(pick === q.role ? null : q.role)}
                      draw={g => matter(g, q, 230, 160)}
                    />
                  ))}
            </div>
            {xb && <BeastPage key={xb.id} x={xb} n={n} />}
            {xp && <PlantPage key={xp.id} p={xp} />}
            {xm && <MatterPage key={xm.role} q={xm} n={n} />}
          </div>
        )}
        {tab === 'folk' && (
          <>
            {n.folk.length > 1 && (
              <div className="rowbtn">
                {n.folk.map((f, k) => (
                  <button key={k} aria-pressed={(pick ?? 0) === k} onClick={() => setPick(k)}>
                    {f.many[0].toUpperCase() + f.many.slice(1)}
                  </button>
                ))}
              </div>
            )}
            {xf && <FolkPage key={pick ?? 0} f={xf} k={pick ?? 0} n={n} />}
          </>
        )}
        {tab === 'works' &&
          (made.length ? (
            <>
              <p>
                {made.length === 1
                  ? 'One great work has been raised.'
                  : `${made.length} great works have been raised.`}{' '}
                {up === made.length
                  ? up === 1
                    ? 'It still stands.'
                    : 'All of them still stand.'
                  : up
                    ? `${up} still ${up === 1 ? 'stands' : 'stand'}.`
                    : 'None of them stands today.'}
              </p>
              <div className={`shelf ${made[pick ?? -1] ? 'open' : ''}`}>
                <div className="plates">
                  {made.map((x, i) => (
                    <button
                      key={x.id}
                      className={`plate ${pick === i ? 'on' : ''}`}
                      aria-pressed={pick === i}
                      onClick={() => setPick(pick === i ? null : i)}
                    >
                      <Plate
                        id={`w${x.id}${x.q.gone}`}
                        w={230}
                        h={160}
                        label={x.q.name}
                        draw={g => drawWork(g, 230, 160, workOf(x))}
                      />
                      <b>{x.q.name}</b>
                      <span>{lifeSpan(x.q.y, x.q.gone)}</span>
                    </button>
                  ))}
                </div>
                {made[pick ?? -1] && <WorkPage key={made[pick!].id} x={made[pick!]} />}
              </div>
            </>
          ) : (
            <p>
              Nobody has raised anything worth a page yet. Golden ages usually start it, and a god can too.
            </p>
          ))}
        {TABS.map(t => tab === t.key && <t.page key={t.key} close={shut} />)}
        {tab === 'beyond' && <Beyond homes={E.f?.homes ?? []} y={E.f!.year} />}
        {tab === 'time' && (
          <>
            <p>
              Before the first village there were 600 million years of this. Numbers are in millions of years.
            </p>
            <ol className="ev deep">
              {n.story.map((s, i) => (
                <li key={i} className={s.died ? 'war' : ''}>
                  <time>{s.mya || 'Now'}</time>
                  <span>{s.s}.</span>
                </li>
              ))}
            </ol>
            <h4>{PAGE.treeOfLife}</h4>
            <Tree n={n} />
          </>
        )}
      </div>
    </div>
  );
}
