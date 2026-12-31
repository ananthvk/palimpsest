// What makes the news. Each entry looks at the world and says how large the news is, then tells it twice: as those in power
// would like it, and as it is. A new kind of news is a new entry. The plain version may hold only what the world holds.
import { keptBecause } from '../../sim/words/phrases';
import { feastsOf, keeps, type Feast } from '../../sim/feasts';
import { CUSTOMS } from '../../sim/feasts/kinds';
import { hiredBy } from '../../sim/companies';
import { does } from '../../sim/companies/told';
import { quartersIn } from '../../sim/flight';
import { outcome } from '../outcome';
import { C, F, P, V, know, the } from '../../sim/core';
import { TK } from '../../sim/tech';
import type { Polity, War } from '../../sim/types';
import { BUILDINGS, type BuildingKey } from '../../sim/town/buildings';
import { whyBuilt } from '../../sim/town/whys';
import type { Desk, Story } from './kinds';

const warOf = (d: Desk): War | undefined =>
  d.w.active
    .map(id => (typeof id === 'number' ? d.w.wars[id] : id))
    .find(W => W && (W.a.includes(d.p.id) || W.d.includes(d.p.id)));
const foeIn = (d: Desk, W: War) => d.w.pol[(W.a.includes(d.p.id) ? W.d : W.a)[0]];
/** Provinces won less provinces lost, for this side. */
const gain = (d: Desk, W: War) => (W.a.includes(d.p.id) ? W.takenA - W.takenD : W.takenD - W.takenA);
const dead = (n: number) => (n < 1 ? `${Math.max(10, Math.round(n * 1000))}` : `${Math.round(n)} thousand`);
const provinces = (n: number) => `${n} ${n === 1 ? 'province' : 'provinces'}`;
const overOf = (d: Desk) =>
  d.w.wars.find(W => W && W.to > 0 && d.w.year - W.to < 2 && (W.a.includes(d.p.id) || W.d.includes(d.p.id)));
const lastScar = (d: Desk) => (d.c.scars ?? []).filter(s => d.w.year - s[0] < 3 && s[1] > 0.12).pop();
const newest = (d: Desk) =>
  Object.entries(d.c.civic?.built ?? {})
    .filter(([k, y]) => d.w.year - y < 6 && BUILDINGS[k as BuildingKey])
    .sort((a, b) => b[1] - a[1])[0];
const sickNow = (d: Desk) => d.w.plag[d.c.cell] > 0.02;

/** The feast this town's people keep best, in one year out of four, so that the paper has other things to say too. */
const feastNow = (d: Desk): Feast | undefined =>
  (d.w.year + d.c.id) % 4 ? undefined : feastsOf(d.w, d.w.cul[d.c.cell]).find(f => keeps(f, d.w.cul[d.c.cell]) > 0.3);
/** The games of this town, if they were held last week. */
const heldNow = (d: Desk) =>
  d.w.play?.meets.find(m => m.city === d.c.id && !m.died && m.last.length && d.w.year - m.last[m.last.length - 1].y < 2);
/** Strangers who came to this town in the last two years. */
const newcomers = (d: Desk) => quartersIn(d.w, d.c.id).find(q => d.w.year - q.y < 2 && q.came >= 0.5);
/** A house of trade with an office here that has just failed. */
const fallen = (d: Desk) =>
  d.w.traders?.all.find(h => h.end && d.w.year - h.end.y < 2 && h.end.how.startsWith('Failed') && h.offices.includes(d.c.id));
export const STORIES: Record<string, Story> = {
  war: {
    size: d => (warOf(d) ? 5 : 0),
    head: d => {
      const W = warOf(d)!;
      const foe = the(foeIn(d, W).name);
      const g = gain(d, W);
      return g > 0
        ? [
            ['VICTORY after victory', `${foe} on its knees`, 'They run, we follow'].map(s =>
              s.replace('VICTORY', 'Victory'),
            ),
            [`Our army holds ${provinces(g)} of ${foe}`, `The war with ${foe} is going well, at a price`],
          ]
        : g < 0
          ? [
              ['Our lines are shorter and stronger', `${foe} walks into the trap`, 'A brilliant step back'],
              [`We have lost ${provinces(-g)} to ${foe}`, `${foe} is winning`],
            ]
          : [
              ['The army stands like a wall', `${foe} dares not move`],
              [`Nothing gained in the war with ${foe}`, 'The war does not move'],
            ];
    },
    body: d => {
      const W = warOf(d)!;
      const foe = P(foeIn(d, W));
      const g = gain(d, W);
      const cost = W.dead > 0.05 ? ` So far ${dead(W.dead)} have died of it, on both sides.` : '';
      const since = `The ${W.name} began in year ${W.from}.`;
      return [
        g > 0
          ? [
              `${d.ruler} has shown ${foe} what we are made of. The enemy’s losses cannot be counted. Ours have not been`,
              `The people of the freed provinces of ${foe} throw flowers. A few have thrown them with the pot`,
            ]
          : g < 0
            ? [
                `By order of ${d.ruler} our army has moved to better ground, which happens to be behind it. ${foe} has fallen for it and followed`,
                `Rumours about lost provinces are spread by friends of ${foe}. The provinces are where they always were`,
              ]
            : [
                `${foe} has thrown everything at our brave men, and has not got one step further. Neither have we, but we did not want to`,
              ],
        [
          `${since}${g > 0 ? ` We hold ${provinces(g)} more than we did.` : g < 0 ? ` We hold ${provinces(-g)} fewer than we did.` : ' The border is where it was.'}${cost}`,
        ],
      ];
    },
    at: d => foeIn(d, warOf(d)!).cap,
  },
  peace: {
    size: d => (!warOf(d) && overOf(d) ? 4.5 : 0),
    head: d => [
      ['Peace with honour', `${d.p.ruler.name} brings peace`],
      ['It is over', 'The war has ended'],
    ],
    body: d => {
      const W = overOf(d)!;
      return [
        [
          `The ${W.name} has ended exactly as ${d.ruler} always said it would. Nobody remembers when that was said, and nobody has asked`,
        ],
        [
          `The ${W.name} is over. ${W.result ? `${outcome(d.w, W)}. ` : ''}It lasted ${W.to - W.from || 'less than one'} ${W.to - W.from > 1 ? 'years' : 'year'} and cost ${dead(W.dead)} lives`,
        ],
      ];
    },
  },
  feast: {
    size: d => (feastNow(d) ? 1.7 : 0),
    head: d => {
      const f = feastNow(d)!;
      return [
        [`${f.name} is upon us`, `Ready for ${f.name}`, `${f.name}, and nothing is prepared`],
        ['Shops close at noon', 'The usual warnings', 'As every year, only more expensive'],
      ];
    },
    body: d => {
      const f = feastNow(d)!;
      const last = f.told[f.told.length - 1];
      return [
        f.does.map(k => `${CUSTOMS[k].s}`),
        last
          ? [`Readers ask what the day is for. As everybody knows, ${last.s}. A letter that claimed something else has not been printed`]
          : [keptBecause(f.why), `For our younger readers: it is because ${f.why}`],
      ];
    },
  },
  games: {
    size: d => (heldNow(d) ? 3.6 : 0),
    head: d => {
      const m = heldNow(d)!;
      const ours = m.last[m.last.length - 1].pol === d.p.id;
      return [
        ours ? ['We win', 'As expected'] : ['A fine week for our guests', 'The hosts were too polite to win'],
        ours ? ['A win at home', `${m.last[m.last.length - 1].who} wins`] : [`${m.last[m.last.length - 1].who} wins, and is not from here`, 'Beaten at home'],
      ];
    },
    body: d => {
      const m = heldNow(d)!;
      const r = m.last[m.last.length - 1];
      const game = d.w.play!.all[m.game - 1];
      const link = `[[y${game.id}|${game.name}]]`;
      return [
        [
          `${r.came} realms came to ${d.c.name} for ${link}, and have now seen what a well run country looks like. ${d.ruler} shook the hand of ${r.who} for a very long time`,
        ],
        [`${r.who} of ${P(d.w.pol[r.pol])} won the ${link} before ${r.came} realms.${r.s ? ` ${r.s}.` : ''} The inns were full, and so was the prison`],
      ];
    },
  },
  strangers: {
    size: d => (newcomers(d) ? 3.2 : 0),
    head: d => {
      const from = d.w.cities[newcomers(d)!.from].name;
      return [
        ['Guests at the gate', 'Our town is generous again', `${from} sends us its people`],
        [`Thousands arrive from ${from}`, `Strangers from ${from}`, 'No beds left'].map(s => (newcomers(d)!.came < 2 ? s.replace('Thousands', 'People') : s)),
      ];
    },
    body: d => {
      const q = newcomers(d)!;
      const from = V(d.w.cities[q.from]);
      return [
        [
          `${d.ruler} has let in people from ${from}, out of kindness. That they work for less has been noticed only afterwards`,
          `People from ${from} have chosen our town over all others. Nobody here is surprised`,
        ],
        [`About ${dead(q.came)} people from ${from} are here since ${q.y}. They left ${q.why}`],
      ];
    },
  },
  bank: {
    size: d => (fallen(d) ? 4.2 : 0),
    head: () => [
      ['No reason for concern', 'Please do not queue', 'Money is not everything'],
      ['The money is gone', 'Doors shut, shutters down', 'Paper'],
    ],
    body: d => {
      const h = fallen(d)!;
      return [
        [`The office of ${h.name} is closed for repairs. Those who stand in front of it are asked to stand somewhere else`],
        [
          `${h.name} has failed, after ${h.end!.y - h.y} years. It had an office here. Whoever holds its paper holds paper`,
          `${h.name} cannot pay. It dealt in ${h.deals}, and in promises of kings`,
        ],
      ];
    },
  },
  hired: {
    size: d => (hiredBy(d.w, d.p.id).length ? 2.4 : 0),
    head: d => {
      const c = hiredBy(d.w, d.p.id)[0];
      return [
        [`${does(`The ${c.name}`, 'joins', 'join')} our cause`, 'Friends in boots', 'More volunteers'],
        [`Who pays the ${c.name}?`, 'Soldiers for hire in the realm', 'They fight for whoever pays'],
      ];
    },
    body: d => {
      const c = hiredBy(d.w, d.p.id)[0];
      const owed = d.w.year - c.paid;
      return [
        [`${c.captain.name} and the ${c.name} fight at our side because they believe in ${P(d.p)}. The wages are a formality`],
        [
          `${c.captain.name} and the ${c.name} have been in our pay since ${c.serves!.y}.${owed > 1 ? ` They were last paid ${owed} years ago.` : ''} ${c.broke ? 'They have left an employer in the middle of a war before' : 'So far they have never left an employer in the middle of a war'}`,
        ],
      ];
    },
  },
  throne: {
    size: d => (d.w.year - d.p.ruler.from < 2 && d.p.reigns.length ? 4 : 0),
    head: d => [
      [`Joy without end for ${d.p.ruler.name}`, 'A new sun rises'],
      [`${d.p.ruler.name} takes over`, 'New ruler, old problems'],
    ],
    body: d => {
      const last = d.p.reigns[d.p.reigns.length - 1];
      const age = d.w.year - d.p.ruler.born;
      return [
        [
          `The whole country weeps for ${last.name} with one eye and laughs for ${d.ruler} with the other. Doctors say that this is possible`,
          `${d.ruler} was already wise as a child, say those who were asked`,
        ],
        [
          `${last.name} is gone after ${last.to - last.from > 1 ? `${last.to - last.from} years` : 'a year'} (${last.how}). ${d.ruler} is ${age} years old and has ${d.p.gold < 0 ? 'inherited debts' : 'found money in the treasury'}`,
        ],
      ];
    },
  },
  hunger: {
    size: d => 7 * Math.max(0, 0.95 - (d.c.civic?.food ?? 1)),
    head: d => [
      ['Eating less is healthy', 'Bread for all, soon', 'Full barns expected'],
      [`${d.c.name} is hungry`, 'There is not enough bread'],
    ],
    body: d => {
      const f = Math.round((d.c.civic?.food ?? 1) * 100);
      return [
        [
          `${d.ruler} eats the same bread as everybody, and will be seen doing so on market day. The thin loaf is a matter of fashion`,
          'There is plenty of bread. It is on its way. Those who say otherwise have been eating it',
        ],
        [
          `The town gets about ${f} parts of every hundred that it needs. ${(d.c.civic?.grain ?? 0) > 0.1 ? 'The granary covers some of the rest' : 'The granary is as good as empty'}`,
        ],
      ];
    },
    at: d => d.c.cell,
  },
  sick: {
    size: d => (sickNow(d) ? 5 : 0),
    head: d => [
      ['A little cough', 'No cause for worry'],
      [`Sickness in ${d.c.name}`, 'Stay at home'],
    ],
    body: d => [
      [
        `There is no sickness in ${V(d.c)}, and it is getting better. ${d.ruler} has left for the country, for the hunting`,
      ],
      [
        `People are dying in ${V(d.c)}. ${know(d.w, d.c.cell, TK.medicine) ? 'The doctors ask everybody to boil the water and keep the windows open' : 'Nobody knows what helps, and everybody sells it'}`,
      ],
    ],
    at: d => d.c.cell,
  },
  wreck: {
    size: d => (lastScar(d) ? 4 + 4 * lastScar(d)![1] : 0),
    head: d => [
      [`${d.c.name} more beautiful than ever`, 'We build, therefore we are'],
      [`${d.c.name} counts what is left`, 'After the ruin'],
    ],
    body: d => {
      const s = lastScar(d)!;
      return [
        [
          `${d.ruler} has walked through the streets of ${V(d.c)} and was moved. New houses will be larger. The old ones were in the way`,
        ],
        [
          `In year ${s[0]}, ${s[2].replace(/^when /, '')}. About ${Math.round(s[1] * 10)} houses in ten were lost`.replace(
            'About 0 houses in ten were lost',
            'Some houses were lost',
          ),
        ],
      ];
    },
    at: d => d.c.cell,
  },
  unrest: {
    size: d => 5 * Math.max(0, d.w.unrest[d.c.cell] - 0.35),
    head: d => [
      ['A few drunk students', 'The people love their ruler'],
      [`${d.c.name} has had enough`, 'Anger in the streets'],
    ],
    body: d => [
      [
        `The crowd before the palace had come to thank ${d.ruler}. The stones were gifts, thrown from a distance out of shyness`,
        'Calm reigns. It reigns with four regiments',
      ],
      [
        `Many people here would rather be ruled by somebody else. ${d.p.unrest > 0.3 ? 'It is the same in much of the country' : 'Elsewhere in the country it is quieter'}`,
      ],
    ],
    at: d => d.c.cell,
  },
  crime: {
    size: d => 3 * Math.max(0, (d.c.civic?.crime ?? 0) - 0.4),
    head: d => [
      ['Never safer', 'Thieves on the run'],
      ['Lock your door', `Thieves own the nights of ${d.c.name}`],
    ],
    body: () => [
      [
        'The watch has the town firmly in hand. Which part of it, the captain would not say, because his watch had been stolen',
        'There are fewer thieves than last year. They have been given uniforms',
        'All thefts of the past month have been solved by no longer counting them',
      ],
      [
        'Purses, doors and cellars are no longer safe after dark. The watch is too small, and some of it is paid twice',
        'Shops close before dark. The dogs have become larger, and so have the thieves',
      ],
    ],
    at: d => d.c.cell,
  },
  debt: {
    size: d => (d.p.gold < 0 ? 2.6 : 0),
    head: () => [
      ['Our money is as good as gold', 'A strong treasury'],
      ['The treasury is empty', 'The country lives on credit'],
    ],
    body: d => [
      [`${d.ruler} has proof that there is money. It is with other people at the moment`],
      [
        `${P(d.p)} owes more than it has. ${d.p.wars ? 'Soldiers are paid late' : 'Clerks are paid late'}, and everybody else is asked for a little more`,
      ],
    ],
  },
  golden: {
    size: d => (d.p.golden ? 3 : 0),
    head: d => [
      [`Thank you, ${d.p.ruler.name}`, 'The best of times'],
      ['Good years', 'Nobody has it better'],
    ],
    body: d => [
      [
        `Never has any people lived so well, thanks to one person alone. Modesty forbids ${d.ruler} to say which`,
      ],
      [
        `Trade is good, the streets are full and people have time to paint. It has been like this since year ${d.p.golden}. It will not last, but it is here`,
      ],
    ],
  },
  works: {
    size: d => (newest(d) ? 1.8 : 0),
    head: d => {
      const n = BUILDINGS[newest(d)![0] as BuildingKey].name;
      return [[`A gift from ${d.p.ruler.name}: ${n}`], [`${d.c.name} has ${n}`]];
    },
    body: d => {
      const [k, y] = newest(d)!;
      const key = k as BuildingKey;
      return [
        [`${d.ruler} had the idea in a dream, and held the ribbon. The masons were also there`],
        [`It was finished in year ${y}, because ${whyBuilt(d.c, key)}`],
      ];
    },
    at: d => d.c.cell,
  },
  faith: {
    size: d => (d.w.rel2[d.c.cell] && d.w.rmix[d.c.cell] > 0.15 ? 2 : 0),
    head: () => [['One people, one prayer'], ['Two kinds of bells']],
    body: d => {
      const [a, b] = [F(d.w.religions[d.w.rel[d.c.cell]]), F(d.w.religions[d.w.rel2[d.c.cell]])];
      return [
        [
          `A handful of people are said to follow ${b}. They are confused, and will be helped`,
          `There is no quarrel about ${b} here, because it is not mentioned`,
          `${b} is a passing fashion, like hats`,
        ],
        [
          `About ${Math.round(d.w.rmix[d.c.cell] * 100)} in a hundred here now follow ${b}. The others hold to ${a}. Mixed weddings have two of everything`,
          `Out of a hundred people here, ${Math.round(d.w.rmix[d.c.cell] * 100)} pray to ${b} and the rest to ${a}. There are two holy days a week now, and nobody works on either`
            .replace('pray to', 'follow')
            .replace('the rest to', 'the rest follow'),
        ],
      ];
    },
    at: d => d.c.cell,
  },
  decree: {
    size: d => (d.p.one ? 2.8 : 0),
    head: () => [['At last we are among ourselves'], ['Pack or bow']],
    body: d => {
      const only = d.p.one!.kind === 'faith' ? F(d.w.religions[d.p.rel]) : `the ${C(d.w.cultures[d.p.cul])}`;
      return [
        [
          `Since ${d.p.one!.by} allows only ${only}, neighbours have so much more in common. Many of the others have chosen to travel`,
        ],
        [
          `The country has been closed to all but ${only} since year ${d.p.one!.y}. ${d.p.one!.left > 1 ? `${dead(d.p.one!.left)} people have left` : 'Nobody has left yet'}`,
        ],
      ];
    },
  },
  dirt: {
    size: d => 2.4 * Math.max(0, (d.c.waste?.dirt ?? 0) - 0.35),
    head: d => [
      ['The smell of progress', `${d.c.name} blooms`],
      [`${d.c.name} stinks`, 'Something must be done about the filth'],
    ],
    body: () => [
      [
        'Strong smells harden the lungs, writes a doctor who lives in the hills',
        'Our heap is higher than that of any town of our size. Visitors ask to be shown it',
      ],
      [
        'The rubbish lies where it falls, and it is making people ill. The council has been told, and has moved upwind',
      ],
    ],
    at: d => d.c.cell,
  },
  plenty: {
    size: d => 1.2 * Math.max(0, (d.c.civic?.food ?? 1) - 1.2),
    head: d => [[`${d.p.ruler.name} makes the corn grow`], ['A good harvest', 'Full barns']],
    body: d => [
      [
        `The fields themselves bow to ${d.ruler}. Farmers say that it was the wind, but farmers say a lot`,
        `Every loaf this year is a loaf from ${d.ruler}. The flour is from the usual place`,
        `The harvest has never been so good, now that the bad ones are no longer written down`,
      ],
      [
        'There is more to eat than the town can eat. The price of bread has fallen, and the bakers look it',
        'The barns are full. Farmers complain, because full barns are cheap barns',
        'It was a good year for the fields. Nobody can say why, and several people have',
      ],
    ],
    at: d => d.c.cell,
  },
};
Object.assign(STORIES, {
  abroad: {
    size: d => (trouble(d) ? 1.6 : 0),
    head: d => {
      const q = the(trouble(d)!.q.name);
      return [
        [`Pity ${q}`, `The end of ${q}`, 'It is worse elsewhere'],
        [`Trouble in ${q}`, `News from ${q}`],
      ];
    },
    body: d => {
      const { q, why } = trouble(d)!;
      return [
        [
          `Travellers from ${P(q)} kiss the ground when they arrive here, we are told. ${d.ruler} has allowed it`,
          `In ${P(q)} they eat grass. Here nobody eats grass who does not want to`,
        ],
        [`${P(q)} ${why}`],
      ];
    },
    at: d => trouble(d)!.q.cap,
  },
} satisfies Record<string, Story>);
/** A neighbour that is worse off, and with what. */
function trouble(d: Desk): { q: Polity; why: string } | null {
  for (const id of d.p.relto.keys()) {
    const q = d.w.pol[id];
    if (!q || q.died || (q.wars && d.p.wars)) continue;
    if (q.unrest > 0.4) {
      return { q, why: `is close to a revolt. ${q.ruler.name} has been seen counting the guards` };
    }
    if (d.w.plag[q.cap] > 0.03) {
      return {
        q,
        why: 'has the sickness in its capital. The border posts have been told to stand further back',
      };
    }
    if (q.wars > 1) return { q, why: `is fighting ${q.wars} wars at once, and has only one army` };
    if (q.gold < -q.income * 2) {
      return { q, why: 'cannot pay what it owes. Its merchants ask for ours, and ours ask for cash' };
    }
  }
  return null;
}
/** When nothing has happened, which happens. */
export const QUIET: [string, string][] = [
  ['Nothing happened', 'The editors have looked everywhere'],
  ['A cow was seen', 'It was seen again later. The owner has been told'],
  ['Weather', 'There was some. More is expected'],
  ['An old man remembers', 'It was better before. He was asked before what, and is thinking about it'],
];
