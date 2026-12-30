// The small news of a court, told in many ways: weddings, wishes, refusals, houses that split and feuds that end.
// `who` is the head of a party, `kin` the party, `r` the ruler, `p` the realm. Every line is true whenever it is asked for.
export const marriesIn = (who: string, kin: string, r: string, p: string) => [
  [
    `A child of ${r} of ${p} marries into ${kin}`,
    `${who} becomes family to ${r} of ${p}`,
    `There is a wedding in ${p}, between the ruling house and ${kin}`,
    `${r} of ${p} gives ${kin} the marriage it asked for`,
    `${kin} and the throne of ${p} have grandchildren in common from now on, if all goes well`,
  ],
  [
    '',
    '. The seating plan takes a year',
    '. From now on they use the front door',
    '. Two old enemies are put at one table, and pass the salt',
    '. The couple had met once, and thought that it went all right',
    '. The bride’s side counts the spoons before and after',
    '. The cake is cut with a sword, and somebody makes the remark about it that everybody expected',
    '. An aunt cries, and it is not clear for which side',
  ],
];
export const refused = (who: string, kin: string, r: string, p: string, what: string) => [
  [
    `${who} asks ${r} of ${p} for ${what}. The answer is no`,
    `${r} of ${p} lets ${kin} wait three days, then refuses ${what}`,
    `${kin} wants ${what}. ${r} of ${p} changes the subject`,
    `${kin} in ${p} will not get ${what} while ${r} lives`,
    `${r} of ${p} listens to ${who} for an hour about ${what}, and says that it was interesting`,
    `For ${what}, ${who} kneels before ${r} of ${p}, and gets up with nothing`,
  ],
  [
    '',
    '. It is said politely, which makes it worse',
    '. The carriage outside is heard to leave quickly',
    '. Somebody will remember that',
    '. The court talks of nothing else until dinner',
    '. The others who wanted to ask for something decide to wait',
    '. The gloves are left behind, on purpose or not',
  ],
];
export const splits = (kin: string, now: string, leaves: string, stays: string, p: string) => [
  [
    `${kin} has grown so large in ${p} that it quarrels with itself. ${leaves} walks out and founds ${now}`,
    `There is no longer one table big enough for ${kin} in ${p}. ${leaves} sets another, and calls it ${now}`,
    `Two people sign as head of ${kin} in ${p} in the same week. ${leaves} gives way, and becomes the head of ${now}`,
    `A wedding of ${kin} in ${p} ends with two tables on their sides. ${leaves} goes home as the head of ${now}`,
    `${leaves} and ${stays} of ${p} no longer agree on what ${kin} is for. ${leaves} leaves, and ${now} begins`,
    `At a funeral in ${p} ${kin} stands in two groups. By evening one of them is ${now}, under ${leaves}`,
    `${leaves} is passed over in ${kin} of ${p}, takes a third of the servants, and comes back as ${now}`,
    `A letter from ${stays} to ${leaves} in ${p} has one adjective too many. ${kin} becomes two, and the other is ${now}`,
    `The lawyers of ${p} divide ${kin}, down to the spoons. ${leaves} calls the smaller half ${now}`,
  ],
];
export const feudEnds = (a: string, b: string, p: string, years: number, dead: number) => {
  const cost = dead ? ` and cost ${dead} ${dead > 1 ? 'lives' : 'life'}` : '';
  return [
    [
      `A wedding ends the feud between ${a} and ${b} in ${p}. It lasted ${years} years${cost}`,
      `${a} and ${b} of ${p} make peace after ${years} years`,
      `${a} and ${b} of ${p} find, after ${years} years, that the only people who still care are the two oldest`,
      `The feud of ${a} and ${b} in ${p} ends over a shared wall that needed mending. It lasted ${years} years${cost}`,
      `In ${p} ${a} sends ${b} a ham. After ${years} years it is understood at once`,
    ],
    [
      '',
      '. Both claim to have won',
      '. The young ones have to be told what it was about, and are disappointed',
      '. The sword makers of the town are sorry to hear it',
      '. They shake hands for so long that it begins to look like something else',
      '. A priest takes the credit',
    ],
  ];
};
