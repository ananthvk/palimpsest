import { groundOf } from './dig';
import type { StaticMap } from './terrain';
import type { World } from './types';
export type Frozen = Omit<World, 'm'>;
/** Everything but the map, which is shared. Where the ground was moved, `laid` says how, and `courses` which rivers
 * have left their beds, and the map is laid again. */
export function freeze(w: World): Frozen {
  const { m, ...rest } = w;
  void m;
  return structuredClone(rest);
}
export const thaw = (f: Frozen, m: StaticMap): World => ({
  ...structuredClone(f),
  m: groundOf(m, f.laid, f.courses),
});
/** A lighter copy for looking ahead: old records are dropped because no law reads them. */
export function freezeLight(w: World): Frozen {
  const { m, ...rest } = w;
  void m;
  return structuredClone({
    ...rest,
    out: [],
    pol: rest.pol.map(p => (p && p.died ? { ...p, reigns: [], relto: new Map() } : p)),
  });
}
