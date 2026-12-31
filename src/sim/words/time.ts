// Lengths of time in words.

/** "less than a year", "one year", "12 years". */
export const inYears = (n: number) => (n < 1 ? 'less than a year' : n === 1 ? 'one year' : `${n} years`);
