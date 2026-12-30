// The worlds kept in this browser. The page and the simulation each put their own half here, so both can wake where they
// slept with nothing worked out again. It is a database and not local storage, which holds too little for one world.
import type { Frozen } from './sim/snapshot';
import type { Game } from './game/prophecy';
import type { Save } from './protocol';

/** What the title page needs to know about a kept world. */
export interface Shelved {
  id: string;
  name: string;
  /** When it was last kept, in milliseconds. */ when: number;
  year: number;
  save: Save;
  realms: number;
  /** In thousands. */ people: number;
  era: string;
  /** A small picture of the map as it was left. */ look?: string;
}
/** The simulation's half: the whole state of the world, and which of its older states are kept beside it. */
export interface Asleep {
  year: number;
  save: Save;
  now: Frozen;
  game: Game | null;
  marks: number[];
}
/** The state of the world at the turn of some century, for turning back. */
export interface Mark {
  f: Frozen;
  g: Game | null;
}
const NAME = 'elsewhen';
let opened: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  opened ??= new Promise((done, fail) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('worlds', { keyPath: 'id' });
      r.result.createObjectStore('parts');
    };
    r.onsuccess = () => done(r.result);
    r.onerror = () => fail(r.error ?? new Error('no database'));
  });
  return opened;
}
type Store = 'worlds' | 'parts';
/** Runs one piece of work on a store and waits until it is safely written. */
async function work<T>(
  store: Store,
  mode: IDBTransactionMode,
  f: (s: IDBObjectStore) => IDBRequest<T> | void,
) {
  const db = await open();
  return new Promise<T>((done, fail) => {
    const t = db.transaction(store, mode);
    const r = f(t.objectStore(store));
    t.oncomplete = () => done(r?.result as T);
    t.onerror = t.onabort = () => fail(t.error ?? new Error('not written'));
  });
}
/** Everything a world has in the shelf starts with its id. */
const under = (id: string) => IDBKeyRange.bound(`${id}/`, `${id}/\uffff`);

export const shelf = {
  worlds: async () =>
    (await work<Shelved[]>('worlds', 'readonly', s => s.getAll() as IDBRequest<Shelved[]>)).sort(
      (a, b) => b.when - a.when,
    ),
  put: (x: Shelved) => work('worlds', 'readwrite', s => s.put(x)),
  part: <T>(id: string, name: string) =>
    work<T | undefined>('parts', 'readonly', s => s.get(`${id}/${name}`) as IDBRequest<T | undefined>),
  names: async (id: string) =>
    (await work<IDBValidKey[]>('parts', 'readonly', s => s.getAllKeys(under(id)))).map(k =>
      String(k).slice(id.length + 1),
    ),
  /** Several parts at once: all of them are written, or none. */
  putParts: (id: string, parts: [name: string, value: unknown][]) =>
    work('parts', 'readwrite', s => {
      for (const [name, value] of parts) s.put(value, `${id}/${name}`);
    }),
  async drop(id: string) {
    await work('worlds', 'readwrite', s => s.delete(id));
    await work('parts', 'readwrite', s => s.delete(under(id)));
  },
};
/** Names of the parts. */
export const SIM = 'sim';
export const PAGE = 'page';
export const markOf = (year: number) => `mark/${year}`;
export const pastOf = (k: number) => `past/${k}`;
