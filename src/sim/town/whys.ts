// Why a town builds something, told in more ways than one. Each reason must be true whenever that building is wanted, so
// look at the need of the building before adding one. A town keeps its reason: the chronicle and its page say the same.
import { hash } from '../rng';
import type { City } from '../types';
import { BUILDINGS, type BuildingKey } from './buildings';

const MORE: Partial<Record<BuildingKey, string[]>> = {
  granary: [
    'the mice were eating better than the masons',
    'last year’s bread should not depend on this year’s rain',
    'somebody had worked out how many days the town would last without a harvest, and said it aloud',
  ],
  mill: [
    'grinding took half of every day, and always the same half of the people',
    'the water was going past anyway',
    'the arms of the women gave out before the grain did',
  ],
  smithy: [
    'hammers all over town kept everybody awake, and now they do it in one place',
    'ploughs, hinges and spears all break in the same week',
    'one smith had begun to name any price he liked',
  ],
  market: [
    'people were trading fish on the temple steps',
    'it rained on the cloth once too often',
    'whoever collects the dues would like to see everybody in one place',
  ],
  harbour: [
    'cargo carried through the surf arrives salted',
    'captains had begun to prefer a town with worse wine and a better quay',
    'the beach was full',
  ],
  inn: [
    'there are only so many cousins one can put up',
    'the traders were sleeping under their carts, and the carts were in the street',
    'somebody noticed what a tired man will pay for a bed',
  ],
  baths: [
    'the healers said so, and for once it was pleasant advice',
    'the town next door was said to have one',
    'nobody could remember which of them had stopped washing first',
  ],
  drains: [
    'the streets had to be crossed on stones',
    'the wind had turned, and the good quarters found out what the poor ones knew',
    'the council had met with the windows closed all summer',
  ],
  healers: [
    'the grave diggers had asked for help',
    'families were hiding the sick from their neighbours',
    'three old women could not be everywhere',
  ],
  school: [
    'the accounts had been wrong for years and nobody could prove it',
    'parents wanted the children out of the workshop and somewhere dry',
    'a teacher had been giving lessons under a tree, and winter came',
  ],
  library: [
    'the scrolls had filled the room of the only man who knew the order they were in',
    'somebody had lit a fire with the wrong book',
    'visitors asked to see it, and there was nothing to show them',
  ],
  wall: [
    'people wanted to sleep on the side of the bed they liked',
    'a ditch had been tried',
    'every traveller asked where the wall was, in a tone of voice',
  ],
  barracks: [
    'an army that lives at the inn drinks at the inn',
    'nobody knew how many soldiers there were until they were put in rows',
    'the captains were tired of looking for their men in the morning',
  ],
  watch: [
    'honest people had begun to carry sticks',
    'every street had hired its own guard, and the guards had begun to fight',
    'the thieves were known by name, and greeted',
  ],
  court: [
    'the same two families had been suing each other in the market for nine years',
    'people were asking the priest, the smith and the strongest, and getting three answers',
    'the judge wanted a door that shuts',
  ],
  cloister: [
    'the hermits kept being visited',
    'there were books to copy and nobody at home to do it in peace',
    'a rich widow left her house to silence',
  ],
  theatre: [
    'the players had been performing on a cart, and the cart broke',
    'everybody already went to the trials for the speeches',
    'it is cheaper than a war and seats more people',
  ],
  bridge: [
    'the ferryman had grown rich and rude',
    'one half of the town had begun to talk differently from the other',
    'every spring took the wooden one',
  ],
};

/** What this town gives as its reason for a building, to be said after "because". */
export function whyBuilt(c: City, key: BuildingKey): string {
  const all = [BUILDINGS[key].why, ...(MORE[key] ?? [])];
  return all[hash(c.id, key.length * 31 + key.charCodeAt(0), 7) % all.length];
}
