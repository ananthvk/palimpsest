// A world is its seed plus what was done to it, so a whole history fits in a link.
import type { Save } from '../protocol';
import type { Shape } from '../sim/terrain';
import { PW, type PowerKey } from '../sim/powers';
export const SHAPES: { key: Shape; name: string }[] = [{ key: 'continents', name: 'Continents' }, { key: 'pangaea', name: 'One great land' }, { key: 'archipelago', name: 'Islands' }, { key: 'inland sea', name: 'Inland sea' }, { key: 'two worlds', name: 'Two worlds' }];
export const SIZES = [{ key: 'small', name: 'Small', w: 136, h: 86 }, { key: 'medium', name: 'Medium', w: 176, h: 110 }, { key: 'large', name: 'Large', w: 224, h: 140 }];
const b64 = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
export function encode(s: Save): string { const c = s.cfg; return b64(JSON.stringify([1, c.seed, SHAPES.findIndex(x => x.key === c.shape), c.w, c.h, Math.round(c.land * 100), s.year, s.mode === 'oracle' ? 1 : 0, s.acts.map(a => [a.y, a.k, a.c, a.a ?? 0, a.b ?? 0])])); }
export function decode(t: string): Save | null { try { const a = JSON.parse(unb(t)); if (a[0] !== 1 || !SHAPES[a[2]] || !(a[3] >= 60 && a[3] <= 260) || !(a[4] >= 40 && a[4] <= 170)) return null; return { v: 1, cfg: { seed: a[1] >>> 0, shape: SHAPES[a[2]].key, w: a[3], h: a[4], land: Math.min(0.6, Math.max(0.2, a[5] / 100)) }, year: a[7] ? 0 : Math.min(6000, a[6] | 0), mode: a[7] ? 'oracle' : 'sandbox', acts: a[7] ? [] : (a[8] as [number, PowerKey, number, number, number][]).filter(x => Array.isArray(x) && x[1] in PW).map(x => ({ y: x[0], k: x[1], c: x[2], a: x[3] || undefined, b: x[4] || undefined })) }; } catch { return null; } }
