// Questions the panels can ask the simulation, beyond the built-in ones in sim.worker.ts. Each system adds one line.
// The interface asks with E.ask<T>('name', ref). An answer is read off the world and must never change it.
import { skyCourt, skyD, skyPeoples } from './sky';
import type { World } from '../sim/types';
export type Answer = (w: World, ref: number) => unknown;
export const ANSWERS: Record<string, Answer> = {
  sky: skyD,
  skyPeoples,
  skyCourt,
};
