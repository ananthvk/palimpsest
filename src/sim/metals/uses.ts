// What metal is for. Each use weighs the numbers of a metal in its own way, so the best one for a sword and the best one
// for a coin are worked out and never written down. To give the world another use, add it here.
import { clamp } from '../dmath';
import type { Metal } from './elements';

export interface Use {
  /** "blades" */ name: string;
  /** Below this nobody bothers. */ least: number;
  fit: (m: Omit<Metal, 'name'>) => number;
}
export const USES = {
  blade: {
    name: 'blades',
    least: 0.3,
    fit: m =>
      m.hard * 0.075 + m.tough * 0.45 - m.rust * 0.1 - clamp((m.heavy - 10) / 20) * 0.4 - m.rare * 0.12,
  },
  armour: {
    name: 'armour',
    least: 0.3,
    fit: m => m.hard * 0.05 + m.tough * 0.6 - clamp(m.heavy / 25) * 0.45 - m.rust * 0.1 - m.rare * 0.2,
  },
  tool: {
    name: 'tools',
    least: 0.25,
    fit: m => m.hard * 0.07 + m.tough * 0.35 - m.rare * 0.5 - m.rust * 0.05,
  },
  statue: {
    name: 'statues',
    least: 0.35,
    fit: m =>
      0.45 * clamp(1 - Math.abs(m.melt - 950) / 1500) +
      0.3 * (1 - m.rust) +
      0.25 * m.shine -
      0.35 * m.rare +
      (m.hard < 2 ? -0.2 : 0),
  },
  coin: {
    name: 'coins',
    least: 0.55,
    fit: m => 0.6 * (1 - 2 * Math.abs(m.rare - 0.75)) + 0.3 * (1 - m.rust) + 0.25 * m.shine,
  },
  wire: { name: 'wire', least: 0.4, fit: m => m.wire - 0.5 * m.rare },
  charm: { name: 'charms and wands', least: 0.25, fit: m => m.mana },
  relic: { name: 'holy things', least: 0.2, fit: m => m.holy + 0.15 * m.shine * (m.holy ? 1 : 0) },
} satisfies Record<string, Use>;
export type UseKey = keyof typeof USES;
