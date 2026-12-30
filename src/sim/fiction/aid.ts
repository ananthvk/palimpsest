// What the laws of a world of fiction add to an army, as a share of it. War asks here and knows nothing else about them.
import type { Polity, World } from '../types';
import { darkArms } from './shadow';

export const aid = (w: World, p: Polity): number => (w.fiction ? darkArms(w, p) : 0);
