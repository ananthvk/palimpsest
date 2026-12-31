// How it looks from below when a power is used on a place. In worlds with many gods the same few powers are used all the time.
type Parts = string[][];

export const blessed = (at: string): Parts => [
  [
    `Heaven smiles on ${at}`,
    `The wheat around ${at} grows taller than the men who cut it`,
    `Rain comes to ${at} exactly when it is asked for`,
    `Every cow near ${at} has twins`,
    `${at} brings in the best harvest anyone can remember`,
    `A field near ${at} that was given up years ago comes up green`,
    `The hens around ${at} do not stop laying, not even in winter`,
    `The orchards of ${at} carry fruit twice in one year`,
    `The stream at ${at} runs clear and full while everybody else’s is low`,
  ],
  [
    '. The granaries overflow',
    '. The farmers are polite about it',
    '. There is an argument about where to put it all',
    '. The price of bread falls, and the bakers complain',
    '. People from the next valley come to look at the soil',
    '. Weddings are moved forward',
    '. Nobody says aloud what it might cost',
  ],
];
export const parched = (at: string): Parts => [
  [
    `The rain stops falling around ${at}`,
    `The wells of ${at} give up one by one`,
    `Clouds come as far as ${at}, look down, and turn back`,
    `The river near ${at} shrinks to a path of warm stones`,
    `The ground around ${at} opens in cracks that a hand fits into`,
    `At ${at} the leaves fall in the middle of summer`,
    `The wind at ${at} brings dust, and then more dust`,
  ],
  [
    '',
    '. Water is sold by the cup',
    '. The seed corn is counted, and then counted again',
    '. The cattle are driven off to wherever there is grass',
    '. Processions go round the fields, and come back thirsty',
    '. Neighbours who shared a ditch stop speaking',
  ],
];
/** Lightning looks for one person. */
export const struck = (ruler: string): Parts => [
  [
    `Lightning finds ${ruler} under a clear sky`,
    `There is one cloud in the sky that day, and it stops above ${ruler}`,
    `${ruler} is in the middle of a sentence when the lightning comes`,
    `The roof above ${ruler} splits, and light comes in that is not the sun`,
    `Out of a whole procession the lightning picks ${ruler}`,
  ],
  [
    '',
    '. The guards on both sides are not even singed',
    '. Nobody at court believes that it was the weather',
    '. The next in line looks up for a long time before going outside',
    '. The priests take care to look surprised',
  ],
];
export const shadowed = (at: string): Parts => [
  [
    `A shadow passes over ${at}`,
    `The dogs of ${at} stop barking, all at once`,
    `A warm wind that smells of nothing goes through ${at} from door to door`,
    `In ${at} the milk turns, and then people begin to cough`,
    `Birds fall silent over ${at} for one evening`,
  ],
  ['', '. By morning the first are sick', '. The healers are up all night', '. The gates are shut too late'],
];
/** Two great beasts meet, and one is left. */
export const beastsFight = (a: string, b: string, place: string | null, lost: string): Parts => [
  place
    ? [
        `${a} and ${b} fight for nine days above ${place}`,
        `Near ${place} ${a} finds ${b} asleep on ground that both call their own`,
        `The people of ${place} think that it is thunder. It is ${a} and ${b}`,
        `${a} and ${b} circle each other over ${place} for a whole summer, and then stop circling`,
        `It rains on ${place} one morning, and the rain is warm and red. Above the clouds are ${a} and ${b}`,
      ]
    : [
        `${a} and ${b} fight for nine days in water that boils`,
        `Far out at sea the water stands up. Under it are ${a} and ${b}`,
        `${a} follows ${b} down to where there is no light, and only one of them comes up`,
        `Sailors tell of two islands that fought. They were ${a} and ${b}`,
      ],
  [
    `. ${lost} falls, and leaves a hole in the map`,
    `. ${lost} does not get up again`,
    `. ${lost} is dead, and nothing dares to come near for a year`,
    `. In the end it is ${lost} that lies still, and the birds come`,
    `. ${lost} loses, and what is left of it is measured by people with ropes`,
  ],
];
