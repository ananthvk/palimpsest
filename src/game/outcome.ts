import { the } from '../sim/core';
import type { World } from '../sim/types';

/** How a war ended, as a sentence. The war keeps bare names, so the articles are put in here. */
export function outcome(w: World, war: World['wars'][number]): string {
  let out = war.result;
  for (const id of new Set([war.a[0], war.d[0]])) {
    const name = w.pol[id]?.name;
    if (name) out = out.replaceAll(name, the(name));
  }
  // A realm that has changed its style since is still written the old way.
  if (out === war.result) out = out.replace(/^(.+?)(?= (?:conquers|wins|becomes) )/, x => the(x));
  return out && `${out[0].toUpperCase()}${out.slice(1)}`;
}
