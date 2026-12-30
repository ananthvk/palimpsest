// What a people eats, and how it is cooked. Nothing is on the table that does not grow, graze or swim where they live, or
// that they cannot yet cook, or that their faith will not have.
import { R } from '../../sim/kinds';
import type { Beast, Plant } from '../../sim/life';
import { cap, word } from '../../sim/language';
import { choose, low, type Lived } from './land';

export interface Dish {
  /** In their own language. */ name: string;
  what: string;
}
export interface Table {
  dishes: Dish[];
  why: string[];
}
const FORBIDS: Record<string, (b: Beast) => boolean> = {
  nomeat: () => true,
  noscale: b => b.sea && b.body.hide === 'scales',
  cow: b => b.size > 1.2 && b.tame > 0.75,
};
/** How food meets fire here: the fuel decides the time it may take, and the time decides the dish. */
function hearth(l: Lived): { way: string[]; why: string } {
  if (l.knows('electric')) {
    return {
      way: ['fried', 'baked', 'grilled'],
      why: 'The kitchen has a switch in it, and the old dishes are kept for feast days',
    };
  }
  if (l.trees < 0.2 && l.graze > 0.35 && l.beasts.some(b => b.tame > 0.7)) {
    return {
      way: ['cooked fast and thin', 'cut small and seared', 'dried in the wind'],
      why: 'There is no wood, and dung burns quickly, so food is cut small and cooked fast',
    };
  }
  if (l.trees < 0.2) {
    return {
      way: ['baked on hot stones', 'left in the sun', 'buried in embers'],
      why: 'Wood is dear, so stones are heated once and used all day',
    };
  }
  if (l.warm < 0.4) {
    return {
      way: ['smoked', 'boiled for a day', 'salted and hung'],
      why: 'The fire never goes out in winter, so a pot can stay on it for a week',
    };
  }
  if (l.warm > 0.62 && l.wet > 0.45) {
    return {
      way: ['steamed in leaves', 'grilled over coals', 'pounded and steamed'],
      why: 'Nothing keeps in this heat, so it is wrapped in leaves and eaten the same day',
    };
  }
  return {
    way: l.knows('pottery') ? ['stewed', 'roasted', 'baked in clay'] : ['roasted', 'baked in ash'],
    why: 'There is wood enough for a slow fire, and they take their time',
  };
}
export function tableOf(l: Lived): Table {
  const { w, c } = l;
  const rel = w.religions[w.rel[l.at]];
  const barred = Object.entries(FORBIDS).filter(([k]) => rel?.teach?.includes(k));
  const allowed = (b: Beast) => !barred.some(([, f]) => f(b));
  const plants = (use: Plant['use']) => l.plants.filter(p => p.use === use);
  const grain = l.knows('farming') ? plants('grain')[0] : undefined;
  const fruit = plants('fruit')[0];
  const spice = plants('spice')[0] ?? (l.goods.has(R.Spice) ? ({ name: 'spice' } as Plant) : undefined);
  const drink = plants('drink')[0];
  const herd = l.beasts.filter(b => !b.sea && b.tame > 0.65 && b.size > 0.2 && allowed(b));
  const game = l.beasts.filter(
    b => !b.sea && b.tame <= 0.65 && b.size > 0.2 && b.diet !== 'meat' && allowed(b),
  );
  const fish = l.coast > 0.2 || l.river > 0.25 ? l.beasts.filter(b => b.sea && b.size < 3 && allowed(b)) : [];
  const fire = hearth(l);
  const how = (k: number) => choose(l, 60 + k, fire.way);
  const say = (k: number) => cap(word(w.langs, c.lang, 7100 + c.id * 17 + k, 2));
  const dishes: Dish[] = [];
  const add = (what: string) => dishes.push({ name: say(dishes.length), what });
  const salt = l.goods.has(R.Salt);
  const meat = (l.knows('herding') ? herd[0] : undefined) ?? game[0];
  const n = (x: { name: string }) => low(x.name);
  if (grain) {
    add(
      l.knows('pottery')
        ? `${n(grain)} ${l.wet > 0.5 ? 'boiled soft' : 'ground and baked flat'}${spice ? `, with ${n(spice)}` : ''}`
        : `${n(grain)} toasted on a stone`,
    );
  }
  if (meat) {
    add(
      `${n(meat)}, ${how(1)}${grain ? `, on ${n(grain)}` : ''}${fruit ? `, with the fruit of the ${n(fruit)}` : ''}`,
    );
  }
  if (fish[0]) add(`${n(fish[0])}, ${salt ? 'salted and kept for the winter' : how(2)}`);
  const milk = l.knows('herding') ? herd.find(b => b.size > 0.7 && b.body.hide === 'fur') : undefined;
  if (milk) add(l.warm > 0.5 ? `sour ${n(milk)} milk, drunk cold` : `hard ${n(milk)} cheese`);
  if (drink) add(l.knows('pottery') ? `a drink made from ${n(drink)}` : `${n(drink)}, chewed`);
  if (dishes.length < 3 && game[1]) add(`${n(game[1])}, ${how(3)}, when the hunters are lucky`);
  if (dishes.length < 2) add('roots, seeds and small things found under stones');
  const race = l.folk?.race;
  const why = race && race.key !== 'human' ? [`What keeps them going: ${low(race.eats)}`] : [];
  why.push(fire.why);
  if (barred.length) {
    why.push(
      `Their faith forbids ${barred[0][0] === 'nomeat' ? 'meat' : barred[0][0] === 'cow' ? 'eating the beast that pulls the plough' : 'fish'}, and the cooks have found ways round it`,
    );
  }
  if (salt) why.push('They have salt, so food travels, and so do they');
  else if (!grain && !l.knows('farming')) {
    why.push('Nothing is sown yet. Supper is wherever it was last seen');
  }
  // Those who live on blood or on light set a table only for guests.
  if (race && (race.drinks || race.risen || race.look.form === 'grove' || race.look.form === 'stone')) {
    return { dishes: dishes.slice(0, 1).map(d => ({ ...d, what: `${d.what}, for guests` })), why };
  }
  return { dishes, why };
}
