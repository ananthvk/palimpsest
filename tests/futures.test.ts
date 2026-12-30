import { describe, expect, it } from 'vitest';
import { Crew, handsFor, type Hand } from '../src/futures/crew';
import type { Job, Seen } from '../src/futures/runs';

const job = { kind: 'cast', ps: [], salt: 0 } as unknown as Job;
const shade = { kind: 'shade' } as unknown as Job;

/** A crew whose helpers answer only when told to, in any order. */
function pretend(most: number) {
  const open: { n: number; id: number; k: number }[] = [];
  const hired: number[] = [];
  const hire = (n: number): Hand => {
    hired.push(n);
    return { job: () => {}, run: (id, k) => void open.push({ n, id, k }), drop: () => {} };
  };
  const crew = new Crew(hire, most);
  const back = (at: number) => {
    const [x] = open.splice(at, 1);
    crew.heard(x.n, x.id, x.k, [x.k * 10]);
  };
  return { crew, open, hired, back };
}

describe('possible futures on several cores', () => {
  it('gives the same answer for any number of helpers and any order', () => {
    const answers: string[] = [];
    for (const most of [1, 3, 6]) {
      for (const late of [false, true]) {
        const p = pretend(most);
        p.crew.add('deal', job, 14, true, s => answers.push(JSON.stringify(s)));
        while (p.open.length) p.back(late ? p.open.length - 1 : 0);
      }
    }
    expect(answers.length).toBe(6);
    expect(new Set(answers).size).toBe(1);
  });
  it('hires no more helpers than it has work for', () => {
    const p = pretend(6);
    p.crew.add('deal', job, 2, true, () => {});
    expect(p.hired.length).toBe(2);
  });
  it('drops a job it was told to forget, and still uses the helper afterwards', () => {
    const p = pretend(1);
    let old = 0;
    let fresh: Seen[] = [];
    p.crew.add('live', job, 3, true, () => old++);
    p.crew.forget(key => key === 'live');
    p.crew.add('live', job, 3, true, s => (fresh = s));
    while (p.open.length) p.back(0);
    expect(old).toBe(0);
    expect(fresh).toEqual([[0], [10], [20]]);
  });
  it('takes prophecies before old deeds', () => {
    const p = pretend(1);
    const order: string[] = [];
    p.crew.add('shade', shade, 4, false, () => order.push('deed'));
    p.crew.add('deal', job, 2, true, () => order.push('prophecy'));
    while (p.open.length) p.back(0);
    expect(order).toEqual(['prophecy', 'deed']);
  });
  it('always has one helper, and leaves cores for the page and the world', () => {
    expect(handsFor(1, 0)).toBe(1);
    expect(handsFor(4, 8)).toBe(2);
    expect(handsFor(8, 4)).toBe(2);
    expect(handsFor(32, 8)).toBe(6);
  });
});
