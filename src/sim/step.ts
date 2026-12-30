import { index, tints } from './core';
import {
  belief,
  census,
  climate,
  custom,
  decayKnowledge,
  disease,
  ethnogenesis,
  fading,
  knowledge,
  people,
} from './land';
import { isReal } from './real';
import { lives } from './lives';
import { poison } from './after/poison';
import { shelters } from './after/shelters';
import { machines } from './machines';
import { blood } from './blood';
import { magic } from './magic';
import { bands } from './bands';
import { banners } from './banners';
import { forts } from './forts';
import { raids } from './raids';
import { sprawl } from './sprawl';
import { tactics } from './tactics';
import { unity } from './unity';
import { civics } from './town';
import { commerce, realms, stateBirth, towns } from './realm';
import { campaigns, diplomacy } from './war';
import { pantheon } from './pantheon';
import { divine } from './divine';
import { wonders } from './wonders';
import { leagues } from './politics';
import { rule } from './rule';
import { statutes } from './statutes';
import { late } from './late';
import { marvels } from './marvels';
import { still } from './still';
import { eras } from './eras';
import { beasts } from './beasts';
import { peoples } from './peoples';
import { letters } from './letters';
import { soil } from './soil';
import { ruins } from './ruins';
import { seams } from './seams';
import { names } from './names';
import { heights } from './heights';
import { calamities } from './calamity';
import { skies } from './skies';
import { heavens } from './heavens';
import { annals } from './annals';
import { dress } from './nature';
import { economy } from './economy';
import { intrigue } from './intrigue';
import { vices } from './vices';
import { thought } from './thought';
import type { World } from './types';
/** One year. The order matters: weather, then hunger, then talk, then power. */
export function step(w: World) {
  dress(w.cfg, w.m);
  w.year++;
  for (const id of w.alive) w.pol[id].trade *= 0.75;
  climate(w);
  skies(w);
  calamities(w);
  soil(w);
  poison(w);
  people(w);
  disease(w);
  knowledge(w);
  decayKnowledge(w);
  still(w);
  custom(w);
  census(w);
  letters(w);
  ruins(w);
  annals(w);
  ethnogenesis(w);
  belief(w);
  fading(w);
  index(w);
  realms(w);
  bands(w);
  stateBirth(w);
  index(w);
  machines(w);
  index(w);
  diplomacy(w);
  leagues(w);
  rule(w);
  statutes(w);
  index(w);
  intrigue(w);
  vices(w);
  index(w);
  unity(w);
  index(w);
  campaigns(w);
  raids(w);
  tactics(w);
  forts(w);
  index(w);
  towns(w);
  civics(w);
  sprawl(w);
  banners(w);
  seams(w);
  commerce(w);
  economy(w);
  marvels(w);
  wonders(w);
  index(w);
  late(w);
  shelters(w);
  beasts(w);
  heights(w);
  if (!isReal(w)) heavens(w);
  thought(w);
  magic(w);
  // Real peoples are not given made up skies, bloodlines or gods that walk about.
  if (!isReal(w)) blood(w);
  peoples(w);
  index(w);
  tints(w);
  names(w);
  eras(w);
  if (!isReal(w)) divine(w);
  pantheon(w);
  lives(w);
}
