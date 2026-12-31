// Every word a faith may use for itself, so that a sentence knows to say the House of Vel. See faithwords.ts for when each fits.
export const GATHERINGS = ['Church', 'Throne', 'Order', 'Law', 'Shield', 'Spear', 'Fellowship', 'House', 'Table', 'Circle', 'School', 'Question', 'Balance', 'Family', 'Hearth', 'Court', 'Breath', 'Grove', 'Well', 'Tent', 'Ford', 'Harbour', 'Stair', 'Lamp', 'Way', 'Path'] as const;
export type Gathering = (typeof GATHERINGS)[number];
