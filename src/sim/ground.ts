// What the ground does to whoever stands on it. Nothing here knows the name of a kind of country. Slope, warmth and water
// decide what grows, and from that follows how hard it is to walk, to build, to farm, to stay healthy and to keep animals.
import { clamp, smooth } from './dmath';

/** What a place is, measured. All run from 0 to about 1. */
export interface Place {
  /** From frozen to scorched. */ warm: number;
  /** Rain, and a river near by. */ wet: number;
  /** The river alone. */ river: number;
  /** Height above the sea. */ high: number;
  /** How far it tilts. */ slope: number;
}
/** What follows from it. */
export interface Ground {
  /** Ground hidden under trees. */ trees: number;
  /** Ground under grass. */ grass: number;
  /** Mud that never dries. */ mud: number;
  /** How well a field does. */ fert: number;
  /** Cost of a day's walk, 1 on an open plain. */ rough: number;
  /** Fevers that live there, for as long as there is standing water and heat. */ sick: number;
  /** Cost of raising a wall, 1 on a dry plain. */ toil: number;
  /** Feed for herds. */ graze: number;
  /** How soon tired soil blows or washes away. */ thin: number;
  /** How well it burns. */ tinder: number;
}
/** Enough grass to live from the saddle. */
export const OPEN = 0.5;
const between = (from: number, to: number, x: number) => clamp((x - from) / (to - from));

/** Trees need more water the warmer it is, and a summer long enough to grow in. */
const treesOf = (p: Place) =>
  smooth(0, 0.24, p.wet - 0.05 - 0.45 * p.warm) * between(0.2, 0.34, p.warm) * between(0.95, 0.6, p.high);
/** Grass takes what trees leave, and lives on less. */
const grassOf = (p: Place, trees: number) =>
  between(0.08, 0.3, p.wet) * between(0.1, 0.36, p.warm) * (1 - 0.85 * trees) * between(0.9, 0.5, p.high);

export function groundOf(p: Place): Ground {
  const flat = 1 - p.slope;
  const trees = treesOf(p);
  const grass = grassOf(p, trees);
  const mud = between(0.66, 0.95, p.wet) * flat * between(0.12, 0.3, p.warm) * between(0.2, 0.02, p.high);
  const frozen = between(0.3, 0.1, p.warm);
  const sand = between(0.2, 0.06, p.wet) * between(0.3, 0.5, p.warm);
  const summer = between(0.22, 0.46, p.warm);
  // Heat and heavy rain wash the goodness out. Grass roots put it back.
  const washed = between(0.62, 0.85, p.warm) * between(0.42, 0.7, p.wet);
  // A long dry season costs a harvest now and then, however good the soil.
  const drought = 0.3 * between(0.7, 0.9, p.warm) * between(0.7, 0.4, p.wet);
  const soil =
    (1 - drought) * (0.62 + 0.3 * grass) * (1 - 0.5 * washed) * (1 - 0.65 * mud) * (1 - 0.7 * p.slope);
  // Standing water and heat breed the flies that carry fever.
  const sick = between(0.55, 0.85, p.warm) * between(0.3, 0.75, p.wet) * (0.45 + 0.55 * flat);
  return {
    trees,
    grass,
    mud,
    fert: summer * between(0.12, 0.42, p.wet) * soil + p.river * (p.warm > 0.3 ? 0.55 : 0.1),
    rough: 1 + 2 * p.high + 1.1 * p.slope + 0.75 * trees * (0.5 + p.warm) + mud + 1.6 * frozen + 0.9 * sand,
    sick,
    // Wood close by helps. Frozen or sodden ground swallows foundations.
    toil: 1 + 1.4 * p.slope + 1.5 * mud + 1.6 * frozen + 0.5 * sand - 0.15 * Math.min(trees, 0.6),
    graze: grass * (1 - 0.7 * sick) * (0.35 + 0.65 * between(0.62, 0.36, p.wet)),
    thin: clamp(0.08 + 0.7 * between(0.46, 0.2, p.wet) + 0.5 * p.slope + 0.55 * washed),
    tinder: clamp((trees + grass) * between(0.95, 0.35, p.wet) * 1.4),
  };
}
