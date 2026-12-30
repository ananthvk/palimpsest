// Several small numbers packed into the one number a question may carry.
const TOWNS = 65536;
const NTH = 16;
/** Travellers on one route. The last number is kept for its aircraft. */
export const MOST_TRAVELLERS = NTH - 1;
/** A route, given by the towns at its ends, and which of its travellers. */
export const routeRef = (a: number, b: number, nth: number) => (a * TOWNS + b) * NTH + nth;
export const fromRouteRef = (ref: number) => {
  const pair = Math.floor(ref / NTH);
  return { a: Math.floor(pair / TOWNS), b: pair % TOWNS, nth: ref % NTH };
};
/** Two peoples side by side. Which is on which side is kept in one number, so that a link to the page is a link to both. */
export const pairId = (a: number, b: number) => a * 65536 + b;
