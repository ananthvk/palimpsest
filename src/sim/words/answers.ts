// What the game answers when a wish of the player cannot be granted. Several powers and decrees refuse for the same reason.
export const NO = {
  answer: 'Nothing answers.',
  alreadyAtWar: 'They are already at war.',
  nobody: 'Nobody by that name is known.',
  noRealm: 'No realm rules there. Pick land inside a border.',
} as const;

export const doesNotHave = (name: string) => `${name} does not have that.`;
export const tooDear = (price: number, have: number) =>
  `That costs ${price} divine points. You have ${Math.floor(have)}.`;
