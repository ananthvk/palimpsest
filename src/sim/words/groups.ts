// The headings that long lists are sorted under. The text is also the key, so a new heading only needs a line here.

/** The laws of the world, `src/sim/rules/list.ts`. */
export const LAWS_ON = {
  ground: 'The sky and the ground',
  life: 'Life',
  peoples: 'Peoples',
  power: 'Power',
  war: 'War',
  work: 'Work and trade',
  belief: 'Belief',
  strange: 'Stranger things',
} as const;

/** The laws that realms make for themselves, `src/sim/subjects.ts`. */
export const MATTERS = {
  life: 'Life and limb',
  property: 'Property and money',
  family: 'Family',
  work: 'Work and standing',
  land: 'Land and beasts',
  faith: 'Faith',
  speech: 'Speech and learning',
  state: 'The state',
  machines: 'Machines and the sky',
  powers: 'Older powers',
} as const;
