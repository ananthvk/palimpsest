// Gods bargain too. Weak ones pay to be left alone, frightened ones look for friends, strong ones make threats.
import { SIGN } from './words/signs';
import { soon } from './bends';
import { pick, rint } from './rng';
import { ev } from './core';
import type { PowerKey } from './powers';
import type { God, Pan } from './pantheon';
import type { World } from './types';

export interface Offer {
  g: number;
  kind: 'pact' | 'tribute' | 'threat' | 'bribe';
  pay: number;
  years: number;
  until: number;
  s: string;
}
/** Miracles that hurt, or that take souls. Using one on a friend ends the friendship. */
export const HARM = new Set<PowerKey>([
  'drought',
  'quake',
  'volcano',
  'meteor',
  'plague',
  'discord',
  'smite',
  'madden',
  'schism',
  'revolt',
  'hatred',
  'holywar',
  'convert',
]);
/** Which god the player is. In the Pantheon always the first, in the Pantheon sandbox any of them, or 0 for no one. */
export const self = (pan: Pan) => pan.you ?? 1;
export const mine = (pan: Pan): God => pan.gods[self(pan) - 1];
export const friends = (w: World, pan: Pan, g: number) => (pan.pacts?.[g] ?? 0) > w.year;
export const angry = (w: World, pan: Pan, g: number) => (pan.grudge?.[g] ?? 0) > w.year;

/** Now and then a rival has something to say. */
export function bargain(w: World, pan: Pan) {
  pan.pacts ??= [];
  pan.grudge ??= [];
  pan.nextOffer ??= w.year + 55;
  const me = mine(pan);
  const o = pan.offer;
  if (o && (w.year >= o.until || pan.gods[o.g - 1].fell)) {
    pan.offer = undefined;
    if (!pan.gods[o.g - 1].fell) settle(w, pan, o, false);
  }
  for (const g of pan.gods) {
    if (g !== me && pan.pacts[g.id] === w.year && !g.fell) {
      ev(
        w,
        'god',
        1,
        `The pact between ${me.name} and ${g.name} runs out. They part politely and start counting`,
        -1,
      );
    }
  }
  if (pan.offer || w.year < pan.nextOffer) return;
  pan.nextOffer = w.year + soon(w, 45 + rint(w, 50));
  const free = pan.gods.filter(
    g => g.id !== self(pan) && !g.fell && !friends(w, pan, g.id) && !angry(w, pan, g.id),
  );
  if (!free.length) return;
  const g = pick(w, free);
  const top = pan.gods.filter(x => x !== g && x !== me && !x.fell).sort((a, b) => b.share - a.share)[0];
  const years = 60 + 10 * rint(w, 4);
  let kind: Offer['kind'];
  let pay = 0;
  let s: string;
  if (pan.league?.g === self(pan)) {
    kind = 'bribe';
    pay = 6 + rint(w, 5);
    s = pick(w, [
      `I swore an oath against you with the others. For ${pay} power I could forget it, for ${years} years`,
      `The league bores me, and the others talk over me. ${pay} power, and I go home for ${years} years`,
    ]);
  } else if (top && top.share > 0.26 && top.share > me.share * 1.1 && top.share > g.share * 1.1) {
    kind = 'pact';
    s = `${top.name} is eating us both. Keep your miracles off my people for ${years} years, and I will keep mine off yours`;
  } else if (me.share > g.share * 1.25) {
    kind = 'tribute';
    pay = Math.min(12, 5 + Math.round(me.share * 14));
    s = pick(w, [
      `You are large and I am tired. Take ${pay} power, and look elsewhere for ${years} years`,
      `My priests have had enough of your miracles. ${pay} power for ${years} years of peace`,
    ]);
  } else if (g.share > me.share * 1.3) {
    kind = 'threat';
    pay = Math.max(3, Math.min(9, Math.round(me.power * 0.4)));
    s = pick(w, [
      `Small gods should pay for the sky they use. ${pay} power, or you will feel my full attention`,
      `I have plagues to spare. ${pay} power buys you ${years} years without them`,
    ]);
  } else {
    kind = 'pact';
    s = `We could waste a century on each other. Or we could not, for ${years} years`;
  }
  pan.offer = { g: g.id, kind, pay, years, until: w.year + 40, s };
  ev(w, 'god', 1, `${g.name} speaks to ${me.name}: ${s}`, -1);
}
function settle(w: World, pan: Pan, o: Offer, yes: boolean) {
  const me = mine(pan);
  const g = pan.gods[o.g - 1];
  if (yes) {
    if (o.kind === 'tribute') {
      me.power = Math.min(40, me.power + o.pay);
      g.power = Math.max(0, g.power - o.pay);
    }
    if (o.kind === 'threat' || o.kind === 'bribe') {
      me.power -= o.pay;
      g.power = Math.min(40, g.power + o.pay);
    }
    pan.pacts![g.id] = w.year + o.years;
    ev(w, 'god', 2, `${me.name} and ${g.name} make a pact for ${o.years} years`, -1);
  } else if (o.kind === 'threat') {
    pan.grudge![g.id] = w.year + 40;
    ev(w, 'god', 1, `${me.name} does not pay. ${g.name} remembers it`, -1);
  }
}
/** When one god nears half of all souls the rest swear to stop it, whoever it is. The league holds until its target is small again. */
export function league(w: World, pan: Pan) {
  const G = pan.gods;
  const me = mine(pan) as God | undefined;
  const L = pan.league;
  const live = G.filter(g => !g.fell);
  if (L) {
    const t = G[L.g - 1];
    if (!t.fell && t.share > 0.39 && live.length > 2) return;
    pan.league = undefined;
    pan.nextLeague = w.year + 70;
    ev(
      w,
      'god',
      3,
      t.fell || t.share <= 0.39
        ? `The league of heaven has done its work. ${t.name} is one god among others again, and the rest go back to quarrelling`
        : 'The league of heaven falls apart. There is no one left to swear with',
      -1,
    );
    return;
  }
  if (w.year < (pan.nextLeague ?? 0) || live.length < 3) return;
  const t = live.reduce((a, b) => (b.share > a.share ? b : a));
  if (t.share < 0.45) return;
  pan.league = { g: t.id, from: w.year };
  pan.pacts ??= [];
  pan.grudge ??= [];
  pan.offer = undefined;
  if (me && t === me) {
    for (const g of live) if (g !== me) pan.pacts[g.id] = 0;
    pan.nextOffer = w.year + soon(w, 20);
    ev(
      w,
      'god',
      3,
      `Nearly half of all people pray to ${me.name}, and the other gods swear a league of heaven against you. ${SIGN.until} two in five souls, they act together and twice as often`,
      -1,
    );
  } else {
    for (const g of live) {
      if (g !== me && g !== t) {
        pan.pacts[g.id] = w.year + 100;
        pan.grudge[g.id] = 0;
      }
    }
    ev(
      w,
      'god',
      3,
      `Nearly half of all people pray to ${t.name}. ${!me || me.fell ? 'The other gods swear' : `${me.name} and the other gods swear`} a league of heaven to stop it, and power flows faster to them all`,
      -1,
    );
  }
}
/** The player's answer: `c` is the god times two, plus one for yes. */
export function reply(w: World, c: number): string {
  const pan = w.pan;
  const o = pan?.offer;
  if (!pan || !o || o.g !== c >> 1) return 'That offer has passed.';
  if (c & 1 && (o.kind === 'threat' || o.kind === 'bribe') && mine(pan).power < o.pay) {
    return `You do not have ${o.pay} power to give.`;
  }
  pan.offer = undefined;
  settle(w, pan, o, !!(c & 1));
  return '';
}
/** A miracle against a friend is a broken word, and the friend has a long memory. */
export function betray(w: World, pan: Pan, victim: God) {
  pan.pacts![victim.id] = 0;
  pan.grudge![victim.id] = w.year + 90;
  for (const g of pan.gods) {
    if (g.id !== self(pan) && friends(w, pan, g.id)) {
      pan.pacts![g.id] = Math.min(pan.pacts![g.id], w.year + 15);
    }
  }
  ev(w, 'god', 3, `${mine(pan).name} breaks a sworn pact with ${victim.name}. The other gods take note`, -1);
}
