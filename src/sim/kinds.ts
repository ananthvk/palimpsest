// The kinds of country and the kinds of goods. On their own so that anything can import them without a circle.
export const enum B { Ocean, Shallows, Ice, Tundra, Taiga, Forest, Grass, Steppe, Desert, Savanna, Jungle, Mountain, Marsh, Mediterranean }
export const BIOMES = ['Ocean', 'Coastal waters', 'Ice cap', 'Tundra', 'Boreal forest', 'Temperate forest', 'Grassland', 'Steppe', 'Desert', 'Savanna', 'Rainforest', 'Mountains', 'Marsh', 'Dry woodland'];
export const enum R { None, Copper, Iron, Gold, Silver, Horses, Salt, Spice, Dyes, Gems, Marble, Furs, Wine, Coal, Oil, Fish }
export const RESOURCES = ['None', 'Copper', 'Iron', 'Gold', 'Silver', 'Horses', 'Salt', 'Spices', 'Dyes', 'Gems', 'Marble', 'Furs', 'Wine', 'Coal', 'Oil', 'Fisheries'];
/** What a world can do without: peoples that stand still, knowledge that is lost, and luck in who thinks of what. */
export const OFF = { still: 1, loss: 2, luck: 4, soil: 8 } as const;
