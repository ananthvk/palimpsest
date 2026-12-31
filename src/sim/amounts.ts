// Numbers of people as they are said. The world counts in thousands, so 1,500 is a million and a half.

/** Thousands of people in words: "300,000", "1.5 million", "22 million". */
export const heads = (v: number) =>
  v >= 1000
    ? `${v >= 10000 ? Math.round(v / 1000) : Math.round(v / 100) / 10} million`
    : `${Math.max(1, Math.round(v))},000`;
