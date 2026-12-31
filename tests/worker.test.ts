// The worker that runs the world, spoken to as the page speaks to it.
import { expect, test, vi } from 'vitest';
import type { FromWorker, ToWorker } from '../src/protocol';

test('a world that begins at year 0 runs, also when the one before it was cut off in its past', { timeout: 60000 }, async () => {
  const heard: { t: string; year?: number }[] = [];
  const page = { onmessage: null as null | ((e: { data: ToWorker }) => void), postMessage: (d: FromWorker) => heard.push(d as never) };
  vi.stubGlobal('self', page);
  vi.stubGlobal('postMessage', page.postMessage);
  await import('../src/sim.worker');
  const cfg = { seed: 3, w: 60, h: 40, shape: 'continents', land: 0.4 };
  const say = (d: unknown) => page.onmessage!({ data: d as ToWorker });
  const year = () => heard.filter(d => d.t === 'f' || d.t === 'frame').at(-1)?.year ?? -1;
  say({ t: 'new', save: { v: 1, cfg, acts: [], year: 5000, mode: 'sandbox' } });
  await new Promise(r => setTimeout(r, 300));
  say({ t: 'new', save: { v: 1, cfg: { ...cfg, seed: 4 }, acts: [], year: 0, mode: 'sandbox' } });
  await vi.waitFor(() => expect(year()).toBe(0), 20000);
  say({ t: 'run', speed: 30, n: 1 });
  await vi.waitFor(() => expect(year()).toBeGreaterThan(5), 20000);
  say({ t: 'run', speed: 0, n: 2 });
  vi.unstubAllGlobals();
});
