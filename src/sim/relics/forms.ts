// The kinds of thing that legends gather around. Which one a master makes depends on who ordered it and what the metal is
// good for. To give the world another kind, add an entry here and a shape in render/relic.ts.
import type { UseKey } from '../metals/uses';
import type { CraftKey } from '../learning/crafts';

export interface Form {
  /** "sword" */ name: string;
  craft: CraftKey;
  /** What its metal has to be good for. */ use: UseKey;
  /** Better odds against a beast or on a field, 0 to 1. */ fight: number;
  /** How much of a right to rule people see in it. */ crown: number;
  /** How well it carries what runes ask for, where words have force. */ holds: number;
  /** Who would order one: warriors, courts, temples, and those who study. */ for: {
    war: number;
    court: number;
    temple: number;
    study: number;
  };
  /** What a master is seen doing with it on the last day. */ last: string;
}
export const FORMS = {
  sword: {
    name: 'sword',
    craft: 'smith',
    use: 'blade',
    fight: 1,
    crown: 0.6,
    holds: 0.8,
    for: { war: 1, court: 0.6, temple: 0.1, study: 0 },
    last: 'cools it for the ninth time and does not say a word until morning',
  },
  spear: {
    name: 'spear',
    craft: 'smith',
    use: 'blade',
    fight: 0.9,
    crown: 0.35,
    holds: 0.7,
    for: { war: 0.8, court: 0.2, temple: 0.2, study: 0 },
    last: 'throws it once, walks to fetch it, and is satisfied',
  },
  axe: {
    name: 'axe',
    craft: 'smith',
    use: 'blade',
    fight: 0.85,
    crown: 0.25,
    holds: 0.6,
    for: { war: 0.7, court: 0.1, temple: 0, study: 0 },
    last: 'splits the anvil with it, by accident, and buys a new anvil',
  },
  helm: {
    name: 'helmet',
    craft: 'smith',
    use: 'armour',
    fight: 0.6,
    crown: 0.5,
    holds: 0.6,
    for: { war: 0.6, court: 0.4, temple: 0, study: 0 },
    last: 'has an apprentice hit it with a hammer all afternoon',
  },
  shield: {
    name: 'shield',
    craft: 'smith',
    use: 'armour',
    fight: 0.65,
    crown: 0.3,
    holds: 0.75,
    for: { war: 0.6, court: 0.2, temple: 0.1, study: 0 },
    last: 'stands behind it and asks for arrows',
  },
  crown: {
    name: 'crown',
    craft: 'smith',
    use: 'coin',
    fight: 0,
    crown: 1,
    holds: 0.6,
    for: { war: 0, court: 1, temple: 0.1, study: 0 },
    last: 'tries it on when nobody is looking',
  },
  ring: {
    name: 'ring',
    craft: 'smith',
    use: 'charm',
    fight: 0.2,
    crown: 0.5,
    holds: 1,
    for: { war: 0.1, court: 0.7, temple: 0.2, study: 0.5 },
    last: 'loses it on the floor for an hour',
  },
  cup: {
    name: 'cup',
    craft: 'smith',
    use: 'relic',
    fight: 0,
    crown: 0.4,
    holds: 0.8,
    for: { war: 0, court: 0.4, temple: 1, study: 0 },
    last: 'drinks water from it, once',
  },
  bell: {
    name: 'bell',
    craft: 'smith',
    use: 'statue',
    fight: 0,
    crown: 0.2,
    holds: 0.7,
    for: { war: 0.1, court: 0.1, temple: 1, study: 0 },
    last: 'rings it, and dogs answer from three villages',
  },
  staff: {
    name: 'staff',
    craft: 'mage',
    use: 'charm',
    fight: 0.6,
    crown: 0.3,
    holds: 1,
    for: { war: 0.2, court: 0.1, temple: 0.4, study: 1 },
    last: 'leans on it, and then for the first time does not need to',
  },
  mirror: {
    name: 'mirror',
    craft: 'mage',
    use: 'charm',
    fight: 0.1,
    crown: 0.3,
    holds: 0.9,
    for: { war: 0, court: 0.4, temple: 0.2, study: 0.8 },
    last: 'looks into it for a long time and covers it with a cloth',
  },
} satisfies Record<string, Form>;
export type FormKey = keyof typeof FORMS;
export const FORM_KEYS = Object.keys(FORMS) as FormKey[];
