// What makes people ill, and what people do about it. A sickness has one true way of getting into somebody. A practice
// helps against some ways and not others, whatever those who practise it believe. Nobody is told which is which.
import type { TK } from '../tech';

export type Way = 'water' | 'air' | 'touch' | 'bite' | 'food' | 'crystal' | 'spore';
export const WAYS: Record<Way, { true: string; needs?: 'mana' | 'strange'; marks: string[] }> = {
  water: {
    true: 'Something very small that lives in dirty water',
    marks: ['The Third Day Fever', 'The Grey Flux', 'The Blue Hand', 'The Well Sickness'],
  },
  air: {
    true: 'Something very small that is coughed from one mouth to the next',
    marks: ['The Red Cough', 'The Sweating Death', 'The Whisper', 'The Winter Lung'],
  },
  touch: {
    true: 'Something very small that lives on skin, sheets and doorknobs',
    marks: ['The Quiet Pox', 'The Weeping Plague', 'The Peeling', 'The Black Spots'],
  },
  bite: {
    true: 'Something very small that rides in fleas and gnats',
    marks: ['The Black Fever', 'The Sleeping Death', 'The Shaking', 'The Marsh Fire'],
  },
  food: {
    true: 'Something missing from what people eat, or a mould on it',
    marks: ['The Dancing Sickness', 'The Soft Bones', 'The Loose Teeth', 'The Burning Feet'],
  },
  crystal: {
    true: 'Mana crystals, which some bodies cannot bear to be near',
    needs: 'mana',
    marks: ['The Violet Sleep', 'The Humming', 'The Glass Blood', 'The Bright Eyes'],
  },
  spore: {
    true: 'The dust of a thing that grows in the lungs and is in no hurry',
    needs: 'strange',
    marks: ['The Green Breath', 'The Garden', 'The Slow Bloom', 'The Moss'],
  },
};
export interface Practice {
  name: string;
  /** What is left of a sickness of each way, 0 to 1. Absent means that it does nothing, and above 1 that it harms. */
  against: Partial<Record<Way, number>>;
  /** What those who do it say it is for. */ belief: string;
  /** How easily somebody comes upon it. */ odds: number;
  tech?: keyof typeof TK;
  /** Nobody does this without knowing what the sickness really is. */ knows?: true;
}
/** Add a practice here. It is found by trying, and judged by the sicknesses of the world it is in. */
export const PRACTICES: Record<string, Practice> = {
  bells: { name: 'ringing bells at it', against: {}, belief: 'sickness dislikes noise', odds: 2 },
  bleeding: {
    name: 'letting blood out of the sick',
    against: { water: 1.15, air: 1.1, touch: 1.1, bite: 1.1, food: 1.25, crystal: 0.8 },
    belief: 'there is too much of it',
    odds: 2,
  },
  posies: {
    name: 'carrying flowers under the nose',
    against: { air: 0.96 },
    belief: 'sickness is a bad smell',
    odds: 1.6,
  },
  smoke: {
    name: 'filling houses with smoke',
    against: { bite: 0.65, spore: 0.7, air: 1.08 },
    belief: 'sickness cannot see in it',
    odds: 1.4,
  },
  shut: {
    name: 'shutting the gates for forty days',
    against: { air: 0.5, touch: 0.45, bite: 0.7, spore: 0.8 },
    belief: 'a sickness gets bored',
    odds: 1,
    tech: 'masonry',
  },
  boil: {
    name: 'boiling water before drinking it',
    against: { water: 0.35 },
    belief: 'hot water is polite',
    odds: 0.8,
    tech: 'pottery',
  },
  wash: {
    name: 'washing hands before eating',
    against: { touch: 0.5, water: 0.75 },
    belief: 'gods prefer it',
    odds: 0.8,
  },
  burn: {
    name: 'burning the beds of the dead',
    against: { touch: 0.6, bite: 0.6, spore: 0.6 },
    belief: 'sickness hides there',
    odds: 1,
  },
  masks: {
    name: 'covering the mouth',
    against: { air: 0.6, spore: 0.45 },
    belief: 'demons enter there',
    odds: 0.6,
  },
  greens: {
    name: 'eating something green every day',
    against: { food: 0.4 },
    belief: 'cows are never ill',
    odds: 0.8,
  },
  away: {
    name: 'moving away from the humming stones',
    against: { crystal: 0.35 },
    belief: 'the stones are jealous',
    odds: 0.8,
  },
  drains: {
    name: 'covering the drains',
    against: { water: 0.4, bite: 0.8 },
    belief: 'the smell had complained',
    odds: 0.5,
    tech: 'masonry',
  },
  cats: {
    name: 'keeping cats in every barn',
    against: { bite: 0.55 },
    belief: 'cats are lucky',
    odds: 0.8,
    tech: 'farming',
  },
  scratch: {
    name: 'giving a small sickness to keep out a large one',
    against: { touch: 0.4, air: 0.6 },
    belief: 'a guest who has eaten does not come back',
    odds: 0.35,
    tech: 'philosophy',
  },
  vaccine: {
    name: 'vaccines',
    against: { touch: 0.12, air: 0.2, bite: 0.3, water: 0.4 },
    belief: 'bodies can be taught',
    odds: 1,
    tech: 'medicine',
    knows: true,
  },
  shield: {
    name: 'lead cloth against the crystals',
    against: { crystal: 0.1 },
    belief: 'some light goes through people',
    odds: 1,
    tech: 'science',
    knows: true,
  },
  mould: {
    name: 'a mould that kills what makes people sick',
    against: { touch: 0.25, water: 0.25, bite: 0.25, air: 0.5 },
    belief: 'one small thing eats another',
    odds: 1,
    tech: 'electric',
    knows: true,
  },
};
