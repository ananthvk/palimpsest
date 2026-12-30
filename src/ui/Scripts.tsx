// The encyclopedia's page of writing: every family of letters in the world, each hand on its own material.
import { E, useEngine } from './engine';
import { handOf } from './Written';
import { Specimen } from './Letters';
import { nature } from '../game/nature';
import { surfaces } from '../sim/surfaces';
import { telling } from '../game/glyphs';
import type { CulV } from '../protocol';
import './css/letters.css';

interface Family {
  seed: number;
  all: CulV[];
  pop: number;
}
function families(): Family[] {
  const o = new Map<number, Family>();
  for (const c of E.culs.values()) {
    if (!c.scr) continue;
    const f = o.get(c.scr.seed) ?? { seed: c.scr.seed, all: [], pop: 0 };
    f.all.push(c);
    if (!c.died && !c.scr.lost) f.pop += c.pop;
    o.set(c.scr.seed, f);
  }
  return [...o.values()].sort((a, b) => b.pop - a.pop || a.seed - b.seed);
}
export function Scripts({ close }: { close: () => void }) {
  useEngine();
  const all = families();
  const n = surfaces(nature(E.m!));
  if (!all.length) {
    return (
      <p>Nobody writes yet. It takes a good deal of trade and forgetting before anyone sees the need.</p>
    );
  }
  return (
    <div className="scripts">
      <p>
        {all.length === 1
          ? 'Writing has been thought of once.'
          : `Writing has been thought of ${all.length} times.`}{' '}
        Everyone else learned it from someone and got it slightly wrong. The same few signs are shown for each
        people.
      </p>
      {all.map(f => (
        <FamilyRow key={f.seed} f={f} close={close} where={n.get(f.all[0].scr!.steps[0].on)!.name} />
      ))}
    </div>
  );
}
function FamilyRow({ f, where, close }: { f: Family; where: string; close: () => void }) {
  const openPeople = (id: number) => {
    close();
    E.select({ kind: 'culture', id });
  };
  const first = f.all[0].scr!;
  const maker = E.culs.get(first.steps[0].c);
  const live = f.all.filter(c => !c.died && !c.scr!.lost).sort((a, b) => b.pop - a.pop);
  const shown = [...live, ...f.all.filter(c => !live.includes(c)).sort((a, b) => a.born - b.born)].slice(
    0,
    12,
  );
  const signs = telling(handOf(first), ['kata', 'mina', 'tolu', 'sere', 'puna', 'lira'], 4);
  return (
    <section>
      <h4>
        Letters of the {maker?.name ?? 'first writers'}, year {first.steps[0].y}, first made for {where}
      </h4>
      <ul className="cousins">
        {shown.map(c => {
          const h = handOf(c.scr!);
          return (
            <li key={c.id} className={live.includes(c) ? '' : 'gone'}>
              <button onClick={() => openPeople(c.id)}>
                <Specimen h={h} signs={signs} n={c.scr!.steps.length} seed={c.id} />
                <span>{c.name}</span>
              </button>
              <small>{live.includes(c) ? h.on.name : `${h.on.name}, no longer read`}</small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
