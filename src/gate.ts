// Workers get their orders in a row. When one needs the real Earth, everything after it waits for the download.
import { needsLoading, ready } from './sim/earth';
import type { MapConfig } from './sim/terrain';

export function inOrder<T>(mapOf: (order: T) => MapConfig | undefined, obey: (order: T) => void) {
  let behind = 0;
  let last: Promise<unknown> = Promise.resolve();
  return (order: T) => {
    const c = mapOf(order);
    if (!behind && !(c && needsLoading(c))) {
      obey(order);
      return;
    }
    behind++;
    last = last
      .then(() => (c ? ready(c) : undefined))
      .then(() => {
        behind--;
        obey(order);
      });
  };
}
