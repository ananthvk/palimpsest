// Every law of the world on one page, built from the table in sim/rules/list.ts. Each has a switch and its own numbers.
import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { useEffect, useState } from 'react';
import { ODDS, RULES, type Group, type Num, type Rule, type RuleKey } from '../sim/rules/list';
import { E, useEngine } from './engine';
import { TELLERS, cleanTeller } from '../sim/tellers';
import { contest } from './god';
import { settled } from './Trial';
import './css/rules.css';

const KEYS = Object.keys(RULES) as RuleKey[];
const GROUPS = [...new Set(KEYS.map(k => RULES[k].group))] as Group[];
/** In a game, or a challenge that others play too, the laws are shut until the player asks for cheats. */
const isGame = () => !!E.f?.game || !!contest(E.f) || !settled();
const here = (r: Rule) =>
  r.needs === 'mana'
    ? !!E.m?.mana
    : r.needs === 'made up'
      ? !E.save?.cfg.real
      : r.needs === 'souls'
        ? !!E.save?.cfg.nature
        : r.needs
          ? E.save?.cfg.fiction === r.needs
          : true;
/** Sliders move finely near the bottom and in larger steps further up. */
const stepOf = ([lo, hi]: Num) => (hi - lo > 20 ? 1 : hi - lo > 4 ? 0.1 : 0.01);
const show = (v: number) => `${Math.round(v * 100) / 100}`;

export function RulesPage({ close }: { close: () => void }) {
  const e = useEngine();
  const [find, setFind] = useState('');
  useEffect(() => E.run(0), []);
  const shut = isGame() && !e.f?.cheats;
  const set = e.f?.rules ?? {};
  const changed = Object.keys(set).length;
  const wanted = find.trim().toLowerCase();
  const fits = (r: Rule) => !wanted || `${r.name} ${r.says}`.toLowerCase().includes(wanted);
  return (
    <div className="veil" onClick={close}>
      <div
        className="menu book lawsheet"
        role="dialog"
        aria-label={PAGE.lawsOfWorld}
        onClick={x => x.stopPropagation()}
      >
        <header>
          <h2>{PAGE.lawsOfWorld}</h2>
          <button onClick={close}>{SAY.close}</button>
        </header>
        <p>
          Everything that happens here comes out of these {KEYS.length} laws. Switch one off and the world
          goes on without it, from this year on.
        </p>
        <Told />
          <Bent />
        {shut ? (
          <Shut />
        ) : (
          <div className="ruletools">
            <input
              placeholder="Find a law"
              aria-label="Find a law"
              value={find}
              onChange={x => setFind(x.target.value)}
            />
            <button onClick={shuffle}>Shuffle the laws</button>
            {changed > 0 && <button onClick={asUsual}>All as usual</button>}
            {changed > 0 && <button onClick={() => anew(close)}>New world with these laws</button>}
          </div>
        )}
        {!wanted && (
          <nav className="rulejump" aria-label="Kinds of law">
            {GROUPS.filter(g => KEYS.some(k => RULES[k].group === g && here(RULES[k]))).map(g => (
              <button key={g} onClick={() => jumpTo(g)}>
                {g}
              </button>
            ))}
          </nav>
        )}
        {GROUPS.map(g => {
          const own = KEYS.filter(k => RULES[k].group === g && here(RULES[k]) && fits(RULES[k]));
          return (
            own.length > 0 && (
              <section key={g} data-group={g}>
                <h3>{g}</h3>
                {own.map(k => (
                  <Law key={k} k={k} set={set} shut={shut} />
                ))}
              </section>
            )
          );
        })}
      </div>
    </div>
  );
}
const MOODS: Record<string, string> = {
  rest: 'Enough has happened. The world may rest for a while',
  rising: 'Something is brewing',
  storm: 'It has been quiet for too long',
  dark: 'These are dark centuries',
  bright: 'These are bright centuries',
};
/** Who tells this world, what it has in mind, and which laws it leans on. */
function Told() {
  const key = cleanTeller(E.save?.cfg.teller);
  const told = E.f?.telling;
  if (!key || !told) return null;
  const leaning = Object.entries(told.laws).sort((a, b) => Math.abs(Math.log(b[1] || 0.1)) - Math.abs(Math.log(a[1] || 0.1)));
  const list = (more: boolean) =>
    leaning
      .filter(([path, v]) => path.endsWith('.odds') && v > 1 === more && v !== 1)
      .slice(0, 6)
      .map(([path]) => (RULES[path.split('.')[0] as RuleKey] as Rule).name.toLowerCase())
      .join(', ');
  return (
    <p>
      <b>{TELLERS[key].name} tells this world.</b> {TELLERS[key].says}
      {told.mood && ` ${MOODS[told.mood]}, since year ${told.since}.`}
      {list(true) && ` More often now: ${list(true)}.`}
      {list(false) && ` Less often: ${list(false)}.`} A law that you change yourself stays as you set it.
    </p>
  );
}
/** What a game changes about life for the sake of play. A world that is only watched has none of this. */
function Bent() {
  const says = E.f?.bend;
  return says ? (
    <p>
      <b>This is a game, so some laws are bent.</b> {says} The Sandbox and every world that you only watch stay true to life.
    </p>
  ) : null;
}
/** Seventy laws make a long page, so each kind can be reached in one press. */
const jumpTo = (g: Group) =>
  document.querySelector(`.lawsheet [data-group="${g}"]`)?.scrollIntoView({ block: 'start' });
function Shut() {
  return (
    <p className="cheat">
      In a game the laws are the same for everybody. You can look, but not touch.
      <button onClick={() => E.allowCheats()}>Allow cheats in this game</button>
      <small>After that this game brings no deeds and no records.</small>
    </p>
  );
}
function Law({ k, set, shut }: { k: RuleKey; set: Record<string, number>; shut: boolean }) {
  const r: Rule = RULES[k];
  const on = (set[k] ?? (r.off ? 0 : 1)) !== 0;
  const nums: [string, Num][] = [
    ...Object.entries(r.nums ?? {}).map(([name, n]): [string, Num] => [`${k}.${name}`, n]),
    ...(r.sure ? [] : [[`${k}.odds`, ODDS] as [string, Num]]),
  ];
  const odd = nums.some(([path]) => set[path] !== undefined);
  return (
    <div className={`ruling ${on ? '' : 'off'}`}>
      <label className="lawname">
        <input
          type="checkbox"
          checked={on}
          disabled={shut || !!r.core}
          onChange={x => E.rule(k, x.target.checked ? 1 : 0)}
        />
        <b>{r.name}</b>
      </label>
      <p>
        {r.says}.{r.core && <small> The world cannot do without this one.</small>}
      </p>
      {on && nums.length > 0 && (
        <details open={odd || undefined}>
          <summary>{odd ? 'Changed numbers' : 'Numbers'}</summary>
          {nums.map(([path, n]) => (
            <Slider key={path} path={path} n={n} now={set[path] ?? n[2]} shut={shut} />
          ))}
        </details>
      )}
    </div>
  );
}
function Slider({ path, n, now, shut }: { path: string; n: Num; now: number; shut: boolean }) {
  const [held, setHeld] = useState<number | null>(null);
  const v = held ?? now;
  const done = () => {
    if (held !== null && held !== now) E.rule(path, held);
    setHeld(null);
  };
  return (
    <label className="num">
      <span>
        {n[3]} <em>{show(v)}</em>
      </span>
      <input
        type="range"
        min={n[0]}
        max={n[1]}
        step={stepOf(n)}
        value={v}
        disabled={shut}
        onChange={x => setHeld(+x.target.value)}
        onPointerUp={done}
        onKeyUp={done}
        onBlur={done}
      />
    </label>
  );
}
function asUsual() {
  for (const path of Object.keys(E.f?.rules ?? {})) {
    const [k, name] = path.split('.');
    const r: Rule = RULES[k as RuleKey];
    E.rule(path, !name ? 1 : name === 'odds' ? 1 : r.nums![name][2]);
  }
}
/** Three laws lifted and six with other chances. Nobody knows what comes of it, which is the point. */
function shuffle() {
  asUsual();
  const some = KEYS.filter(k => here(RULES[k])).sort(() => Math.random() - 0.5);
  const free = some.filter(k => !(RULES[k] as Rule).core);
  for (const k of free.slice(0, 3)) E.rule(k, 0);
  for (const k of some.filter(q => !(RULES[q] as Rule).sure && !free.slice(0, 3).includes(q)).slice(0, 6)) {
    E.rule(`${k}.odds`, Math.random() < 0.4 ? 0.2 : 1.5 + Math.round(Math.random() * 50) / 10);
  }
}
function anew(close: () => void) {
  const s = E.save!;
  E.start(
    {
      v: 1,
      cfg: { ...s.cfg, seed: Math.floor(Math.random() * 1e9), rules: { ...E.f?.rules } },
      acts: [],
      year: 0,
      mode: s.mode === 'gods' ? 'gods' : 'sandbox',
    },
    'play',
  );
  close();
}
