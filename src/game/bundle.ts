// Turns anything the game keeps into one small file and back: plain JSON, with lists of numbers as base64, then zipped.
const LISTS = {
  Uint8Array,
  Uint16Array,
  Uint32Array,
  Int8Array,
  Int16Array,
  Int32Array,
  Float32Array,
  Float64Array,
} as const;
type ListName = keyof typeof LISTS;
/** The mark on anything JSON cannot say by itself. */
const SIGN = '$is';

function to64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}
const from64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

function out(_: string, v: unknown): unknown {
  if (typeof v === 'number' && !Number.isFinite(v)) return { [SIGN]: 'number', v: String(v) };
  if (v instanceof Map) return { [SIGN]: 'Map', v: [...v] };
  if (v instanceof Set) return { [SIGN]: 'Set', v: [...v] };
  if (ArrayBuffer.isView(v)) {
    return { [SIGN]: v.constructor.name, v: to64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
  }
  // JSON would turn a gap into null, and a list with gaps is not a list of nulls.
  if (Array.isArray(v) && gappy(v)) {
    return {
      [SIGN]: 'Gaps',
      n: v.length,
      v: Object.keys(v).flatMap(k => (v[+k] === undefined ? [] : [[+k, v[+k]]])),
    };
  }
  return v;
}
function gappy(v: unknown[]): boolean {
  for (let i = 0; i < v.length; i++) if (v[i] === undefined) return true;
  return false;
}
function filled(n: number, v: [number, unknown][]): unknown[] {
  const list = new Array(n);
  for (const [i, x] of v) list[i] = x;
  return list;
}
function back(_: string, v: unknown): unknown {
  if (!v || typeof v !== 'object' || !(SIGN in v)) return v;
  const x = v as unknown as { [SIGN]: string; n?: number; v: never };
  if (x[SIGN] === 'number') return Number(x.v);
  if (x[SIGN] === 'Gaps') return filled(x.n ?? 0, x.v);
  if (x[SIGN] === 'Map') return new Map(x.v);
  if (x[SIGN] === 'Set') return new Set(x.v);
  if (!Object.hasOwn(LISTS, x[SIGN])) throw new Error('not a list this game knows');
  return new LISTS[x[SIGN] as ListName](from64(x.v).buffer);
}
export const write = (x: unknown) => JSON.stringify(x, out);
export const read = <T>(s: string) => JSON.parse(s, back) as T;

const through = (b: Blob, by: ReadableWritablePair<Uint8Array, BufferSource>) =>
  new Response(b.stream().pipeThrough(by as never));
export const zip = (s: string) => through(new Blob([s]), new CompressionStream('gzip') as never).blob();
/** Reads a file, zipped or plain. */
export async function unzip(b: Blob): Promise<string> {
  const head = new Uint8Array(await b.slice(0, 2).arrayBuffer());
  const zipped = head[0] === 0x1f && head[1] === 0x8b;
  return zipped ? through(b, new DecompressionStream('gzip') as never).text() : b.text();
}
