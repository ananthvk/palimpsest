// The daily challenge, beside the map: the aim, how near it is, and what it cost.
import { PAGE } from '../words/pages';
import { useState } from 'react';
import { E, useEngine } from './engine';
import { FROM, keep, results, streak, today, trialOf, type Sight } from '../game/trial';
import { PW } from '../sim/powers';
import { show } from './Inspector';
import type { Frame, Save } from '../protocol';

export interface Trial {
  day: number;
  mark: number;
  name: string;
  used: number;
  best: number;
  now: string;
  done: number;
  lost: boolean;
  who: string;
  id?: number;
}
const sight = (f: Frame): Sight => ({
  year: f.year,
  land: E.m!.landCells.length,
  people: f.stats.pop,
  pols: [...E.pols.values()],
  rels: [...E.rels.values()],
  cities: f.cities,
});
export function startTrial(day = today()) {
  const { cfg } = trialOf(day);
  E.start(
    {
      v: 1,
      cfg,
      acts: [],
      year: FROM,
      mode: 'sandbox',
      trial: { day, mark: 0, name: '', used: 0, best: 0, now: '', done: 0, lost: false, who: '' },
    } satisfies Save,
    'play',
  );
}
/** Looks at the world once a frame, until the matter is settled. */
/** Where on the map the challenge is about to happen, or -1 when it is about the whole world. */
export const scene = (t: Trial, f: Frame) => {
  const k = trialOf(t.day).goal.kind;
  const id = t.id ?? t.mark;
  return (
    (k === 'city'
      ? f.cities.find(c => c.id === id)?.cell
      : k === 'polity'
        ? f.pols.find(p => p.id === id)?.cap
        : -1) ?? -1
  );
};
export function judge(t: Trial, f: Frame) {
  if (t.done || t.lost || f.year < FROM) return;
  const { goal } = trialOf(t.day);
  const s = sight(f);
  if (!t.name) {
    t.mark = goal.pick?.(s) ?? 0;
    t.name = E.pols.get(t.mark)?.name ?? 'the world';
  }
  const r = goal.at(s, t.mark);
  t.best = r.v / goal.need;
  t.now = r.now;
  t.who = r.who;
  t.id = r.id;
  if (r.v >= goal.need) {
    t.done = f.year;
    if (!f.cheats) keep(t.day, t.used);
    E.run(0);
    E.note(`Done in year ${f.year}, with ${t.used} ${t.used === 1 ? 'miracle' : 'miracles'}`, 'good');
  } else if (f.year >= FROM + goal.years) {
    t.lost = true;
    E.run(0);
    E.note(PAGE.timeIsUp, 'bad');
  }
}
export const settled = () => {
  const t = E.save?.trial;
  return !t || !!t.done || t.lost;
};
export function TrialPanel() {
  const e = useEngine();
  const t = e.save?.trial;
  const [msg, setMsg] = useState('');
  if (!t || !e.f) return null;
  const { goal } = trialOf(t.day);
  const end = FROM + goal.years;
  const mine = results()[t.day];
  const n = streak(t.day);
  const m = (k: number) => `${k} ${k === 1 ? 'miracle' : 'miracles'}`;
  const share = async () => {
    const s = `Elsewhen, challenge ${t.day}: ${goal.name}. ${t.done ? `Done with ${m(t.used)}, in year ${t.done}.` : 'The world won.'} ${location.origin}`;
    try {
      await navigator.clipboard.writeText(s);
      setMsg('Copied. Paste it anywhere.');
    } catch {
      setMsg(s);
    }
  };
  return (
    <div className="oracle trial">
      <header>
        <h2>{goal.name}</h2>
        <span className="powernow">
          <b>{t.used}</b> {t.used === 1 ? 'miracle' : 'miracles'}
        </span>
      </header>
      <p className="goalline">
        {goal.say(t.name)}
        {goal.years < 400 || !t.done ? `, before year ${end}` : ''}.
      </p>
      <div className="need">
        <div className="meter">
          <i style={{ width: `${Math.min(100, Math.max(0, t.best) * 100)}%` }} />
        </div>
        <p>
          {/* Nothing has been counted before the first city, so there is no sentence for it yet. */}
          {t.now && `${t.now}. `}
          {!t.done && !t.lost && `${Math.max(0, end - e.f.year)} years left.`}
        </p>
      </div>
      {t.done ? (
        <div className="callout gold">
          <h3>Done, with {m(t.used)}</h3>
          <p>
            It took until year {t.done}.{' '}
            {mine !== undefined && mine < t.used
              ? `Your best today is ${m(mine)}.`
              : 'That is your best today.'}
            {n > 1 ? ` You have done ${n} days in a row.` : ''}
          </p>
        </div>
      ) : t.lost ? (
        <div className="callout">
          <h3>{PAGE.timeIsUp}</h3>
          <p>
            Year {end} has come and the world went its own way. It will do the same again unless you change
            something sooner.
          </p>
        </div>
      ) : (
        <p className="gifts">
          Every power is open to you, and each miracle counts. The fewer the better. There is no going back in
          time, and the laws stay as they are. Everyone who plays today gets this same world.
        </p>
      )}
      {!t.done && !t.lost && (
        <section className="trialtips">
          <h3>Where to begin</h3>
          <p>{goal.tip}</p>
          <div className="rowbtn helps">
            {goal.kit.map(k => (
              <button key={k} title={PW[k].note} aria-pressed={e.power === k} onClick={() => E.arm(k)}>
                {PW[k].name}
              </button>
            ))}
          </div>
          {goal.kind && !!t.id && (
            <button onClick={() => show({ kind: goal.kind!, id: t.id! })}>Look at {t.who}</button>
          )}
        </section>
      )}
      {(t.done > 0 || t.lost) && (
        <div className="rowbtn">
          <button className="strong" onClick={() => startTrial(t.day)}>
            Try again
          </button>
          <button onClick={share}>Copy result</button>
        </div>
      )}
      {(t.done > 0 || t.lost) && (
        <p className="gifts">Or press Play and see what becomes of it. A new challenge comes every day.</p>
      )}
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
