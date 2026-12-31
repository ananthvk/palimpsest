// Keeping, opening, exporting and bringing back whole worlds, on the page's side.
import { useSyncExternalStore } from 'react';
import { read, unzip, write, zip } from '../game/bundle';
import { PAGE, SIM, markOf, pastOf, shelf, type Asleep, type Shelved } from '../shelf';
import type { Save } from '../protocol';
import type { Past, Piece } from './archive';
import { E } from './engine';
import { cam } from './map/camera';
import { decode } from './link';

/** The page's half of a kept world: everything the map and the panels have been told so far. */
export interface Page {
  year: number;
  parts: ReturnType<typeof E.told>;
  pieces: number;
  cam: { x: number; y: number; z: number };
}
let list: Shelved[] | null = null;
const subs = new Set<() => void>();
async function refresh() {
  try {
    list = await shelf.worlds();
  } catch {
    list = []; // A private window has no shelf.
  }
  for (const f of subs) f();
}
export function useWorlds(): Shelved[] {
  return useSyncExternalStore(
    f => {
      subs.add(f);
      if (!list) void refresh();
      return () => subs.delete(f);
    },
    () => list ?? NONE,
  );
}
const NONE: Shelved[] = [];
export const newId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

/** A world is called after its greatest people until its owner knows better. */
function nameOf(): string {
  const great = [...E.culs.values()].filter(c => !c.died).sort((a, b) => b.pop - a.pop)[0];
  return great ? `World of the ${great.name}` : `World ${E.save?.cfg.seed ?? ''}`;
}
function picture(): string | undefined {
  const [land, , , , top] = document.querySelectorAll<HTMLCanvasElement>('.map canvas');
  if (!land?.width) return undefined;
  const c = document.createElement('canvas');
  c.width = 208;
  c.height = 124;
  const g = c.getContext('2d')!;
  for (const from of [land, top]) {
    if (!from?.width) continue;
    const k = Math.max(c.width / from.width, c.height / from.height) * 1.15;
    const [w, h] = [from.width * k, from.height * k];
    g.drawImage(from, (c.width - w) / 2, (c.height - h) / 2, w, h);
  }
  return c.toDataURL('image/webp', 0.72);
}
let busy = false;
let warned = false;
/** Keeps the world being played. The simulation answers when its half is written, and the page's half goes with it. */
export async function keep(): Promise<boolean> {
  if (busy || !E.world || E.screen !== 'play' || !E.f || E.progress || !E.f.year) return false;
  busy = true;
  const world = E.world;
  try {
    const { year, save, written } = await E.sleep(world.id);
    const page: Page = { year, parts: E.told(), pieces: E.ar.pieces, cam: { ...cam } };
    const from = Math.min(world.pieces, page.pieces - 1);
    const past = E.ar.cutUp(Math.max(0, from)).map(([k, p]) => [pastOf(k), p] as [string, unknown]);
    world.pieces = page.pieces;
    world.name ||= nameOf();
    const meta: Shelved = {
      id: world.id,
      name: world.name,
      when: Date.now(),
      year,
      save: E.save?.trial ? { ...save, trial: { ...E.save.trial } } : save,
      realms: E.f.stats.states,
      people: E.f.stats.pop,
      era: E.f.era,
      look: picture(),
    };
    await shelf.putParts(world.id, [[PAGE, page], ...past]);
    if (!(await written)) throw new Error('the simulation could not write');
    await shelf.put(meta);
    await refresh();
    return true;
  } catch {
    world.pieces = 0;
    if (!warned) E.note('This browser will not keep worlds. Export this one to a file instead.', 'bad');
    warned = true;
    return false;
  } finally {
    busy = false;
  }
}
/** Opens a kept world. If its halves do not fit, the history is worked out again from the seed and the deeds. */
export async function openWorld(w: Shelved) {
  const [page, sim] = await Promise.all([
    shelf.part<Page>(w.id, PAGE).catch(() => undefined),
    shelf.part<Asleep>(w.id, SIM).catch(() => undefined),
  ]);
  const whole = page && sim && page.year === sim.year;
  const pieces = whole
    ? await Promise.all(Array.from({ length: page.pieces }, (_, k) => shelf.part<Piece>(w.id, pastOf(k))))
    : [];
  const world = { id: w.id, name: w.name, pieces: 0 };
  if (!whole || pieces.some(p => !p)) {
    E.start(w.save, 'play', { world });
    return;
  }
  world.pieces = page.pieces;
  E.start(w.save, 'play', { world, wake: { parts: page.parts, past: pieces as Piece[] } });
  E.view0 = page.cam;
}
export async function rename(w: { id: string; name: string }, name: string) {
  const was = (await shelf.worlds()).find(x => x.id === w.id);
  if (was) await shelf.put({ ...was, name });
  if (E.world?.id === w.id) E.world.name = name;
  await refresh();
}
export async function drop(id: string) {
  await shelf.drop(id);
  await refresh();
}
/** The first line of a saved world, so that another file is not taken for one. */
const MARK = 'a world from Elsewhen';
interface File {
  what: typeof MARK;
  world: Shelved;
  parts: [string, unknown][];
}
/** Older states of the world to put in a file: one in so many, or the file grows too large to send to anyone. */
const FEWER = 5;
/** The whole world as one file: its settings, every deed of the player, and everything that happened. */
export async function exportWorld(w: Shelved) {
  const sim = await shelf.part<Asleep>(w.id, SIM);
  const parts: [string, unknown][] = [];
  if (sim) {
    const marks = sim.marks.filter((_, k) => k % FEWER === 0);
    for (const name of await shelf.names(w.id)) {
      if (!name.startsWith('mark/') || marks.some(y => markOf(y) === name)) {
        parts.push([name, name === SIM ? { ...sim, marks } : await shelf.part(w.id, name)]);
      }
    }
  }
  const file: File = { what: MARK, world: w, parts };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await zip(write(file)));
  a.download = `${w.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}-year-${w.year}.elsewhen`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** Brings a world back from a file, or from a link or its code pasted as text. Gives what went wrong, or nothing. */
export async function importWorld(from: Blob | string): Promise<string> {
  let text: string;
  try {
    text = typeof from === 'string' ? from.trim() : await unzip(from);
  } catch {
    return 'That file could not be read.';
  }
  const save = decode(text.slice(text.lastIndexOf('#') + 1));
  if (save) {
    E.start(save, 'play');
    return '';
  }
  try {
    const file = read<File>(text);
    const ok = file.what === MARK && file.world?.save?.cfg && Array.isArray(file.parts);
    if (!ok) return 'That is not a world from this game.';
    const id = newId();
    await shelf.putParts(id, file.parts);
    await shelf.put({ ...file.world, id, when: Date.now() });
    await refresh();
    return '';
  } catch {
    return 'That is not a world from this game, or this browser has no room for it.';
  }
}
export type { Past, Save };
