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
    'the river was cold, and people had begun to say so',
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
  well: ['the bucket came up with less in it every year', 'people were walking for water before it was light', 'two families had begun to guard the stream'],
  cistern: ['rain was falling on the roofs and running away', 'water had become something one buys', 'the well was low by the middle of every summer'],
  aqueduct: ['the hills had water and the town had people', 'the queue at the wells had its own songs by now', 'washing had become a matter of opinion'],
  silos: ['the granary was full, and the harvest was still coming in', 'a town of this size eats a hill of grain every month', 'grain was being kept in the temple, and the mice had found religion'],
  lanterns: ['somebody pointed out that it was happening anyway, and paid no tax', 'every tavern was full of people pretending to look for a cousin', 'loneliness, it was found, comes with money in its pocket'],
  woodlot: ['the roof beams were coming from two valleys away', 'children had never seen a tree that they were not told to carry home', 'the baker and the smith were bidding for the same log'],
  charcoal: ['the forges wanted a hotter fire than a log can give', 'smoke was all that some fires produced', 'a cart of charcoal does the work of three carts of wood'],
  kilns: ['the clay by the river was good, and somebody had noticed', 'soup is hard to carry in the hands', 'half the houses were eating out of the other half’s pots'],
  foundry: ['a bell, a plough and a cauldron were all wanted before winter', 'pouring is quicker than hammering', 'the orders were nailed to the smith’s door three deep'],
  lighthouse: ['the rocks were in the same place every night, and the captains were not', 'a fire on the beach had been good enough for smaller ships', 'the widows of the harbour had asked for it, together'],
  exchange: ['bargains were being made in taverns, and forgotten there', 'nobody could say what grain cost, only what it had cost', 'a handshake no longer reaches as far as the goods do'],
  hospital: ['there were more sick than the healers had floors for', 'two doctors had been seen agreeing, and it seemed a shame to waste it', 'it had turned out that beds help'],
  university: ['the young were leaving to study elsewhere, and writing home about it', 'there were too many books for one master to have read', 'the town wanted to be known for something other than its cheese'],
  laboratory: ['the kitchen had been on fire twice', 'the scholars had run out of things to settle by shouting', 'somebody needed a room in which to be wrong in private'],
  warschool: ['officers had been chosen for their hats', 'the old soldiers were dying, and taking what they knew with them', 'nobody could say afterwards who had given the order to run', 'courage had been tried'],
  prison: ['the cellar under the court was full', 'nobody could agree on what else to do with them', 'the thieves had begun to greet the judge by name'],
  almshouse: ['the old had nowhere to go, and went to the market place', 'the winter had been counted, afterwards, in people', 'the rich were tired of being asked in the street'],
  arena: ['the people had asked for bread, and the other thing was cheaper', 'fights were going on behind the tannery, without tickets', 'the town had grown too large to know itself, and wanted to sit in one place and look'],
  gardens: ['the rich had green behind their walls, and the walls were not very high', 'people were having their picnics in the graveyard', 'somebody in the palace had been told to walk more'],
  firewatch: ['the bakers’ quarter had been rebuilt three times', 'whoever smelled smoke had been expected to mention it', 'thatch, lamps and wind had met once too often'],
  braces: ['every family had a cup that had fallen off a shelf', 'the old houses had shown which way they like to fall', 'the last time, the houses that bent were the ones that stood'],
  chimneys: ['a machine was found to do the work of forty, and to need fifty', 'people were coming in from the fields and asking for anything at all', 'the owners had done the sums, and the river was not in the sums'],
  station: ['the rails had to stop somewhere', 'the coach took a day, and the innkeepers on the way were the only ones in favour of it', 'milk goes sour at the speed of a horse'],
  powerhouse: ['the machines were hungry, and belts and shafts could feed only so many', 'after dark the whole town belonged to whoever had a candle', 'whoever sold the lamp oil had become insufferable'],
  airfield: ['the flat field outside was being landed on already', 'letters were arriving faster than the people who had written them', 'the mayor had once been sick on a ship'],
  exchanges: ['the clerks had filled the attic with paper, and then the floor below it', 'every question about the town took a week, and the town had changed by then', 'the machines were cheaper than the coffee for those who did it before'],
  farms: ['the last field inside the walls had been sold for houses', 'food was coming further every year', 'lettuce, it turned out, does not mind stairs'],
  circle: ['milk was turning blue on certain days', 'dogs had begun to look at one corner of the square', 'something had come up the well, and gone down again'],
  spire: ['two of them had quarrelled in the market, and the market was gone', 'parents did not want them at the ordinary school', 'a tower keeps them near the sky, and away from the hay'],
};

/** What this town gives as its reason for a building, to be said after "because". */
export function whyBuilt(c: City, key: BuildingKey): string {
  const all = [BUILDINGS[key].why, ...(MORE[key] ?? [])];
  return all[hash(c.id, key.length * 31 + key.charCodeAt(0), 7) % all.length];
}
