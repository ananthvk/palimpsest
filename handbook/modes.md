# Modes

**Pantheon** is the main game. Four gods, each living on the worship of the faiths that descend from the voice its first people heard. Worship gives power, power buys miracles. Win by holding three in five souls. The loop: read the map, answer a prayer for a cheap gain, spoil a rival's plot in time, invest in a realm that will carry your faith. Rivals have tempers, offer pacts, remember betrayals. When a god nears half of all souls the others form a league of heaven. It ends with "your legend", told from the record. A repeated miracle costs more for a generation, unless it was prayed for. Rival gods come in five kinds, from gentle to clever and cruel. The clever ones think with bred minds and answer prayers the player neglects.

**Sandbox.** Every power is free and time can be rewound. The best loop we found: ask a realm for its stars, find that it is doomed, save it, and let the chronicle confirm it 25 years later. That confirmation is honest: eight worlds with the deed are compared with eight without (`src/game/ripple.ts`). A deed that did nothing is told so.

**The Oracle.** Speak prophecies, then make them come true with little influence. The odds are measured by running the future many times, never guessed. Unlikely prophecies pay more.

**Today's challenge.** One world and one goal per UTC day. Fewest miracles wins. Goals in `src/game/trial.ts` were chosen by measuring which are possible but do not happen alone (`scripts/trial.ts`, `scripts/kits.ts`).

**Shared by all modes.** Follow one realm, people or faith until its epitaph. Deeds (achievements) in `src/ui/deeds.ts`. The Book of ages. Export as picture, film or illustrated book.

**Among the gods** and **Pantheon sandbox** (mode `gods`) share one heaven that starts empty (`openHeaven` in `src/sim/divine/index.ts`). In the first the player is a god like the others: miracles, thefts and blows cost divine points, and nobody takes orders. In the second (`fair` unset) the player can also give, take, forbid, cast down or become a god. `src/ui/god.ts` says who the player is: use `contest`, `myGod` and `payer`, never `pan.gods[0]`. Read a heaven in the terminal with `npx tsx scripts/gods.ts 7 1500 magic`.

**Lives.** Follow one person from birth to death, somebody born anywhere or a ruler, a master or a hero. They want something, meet others, and the large events of the world reach them. In the Sandbox they can be given gifts and curses. People can be kept as favourites.

**Our own past.** The real Earth with real names. See [worlds.md](worlds.md).

**Cheats.** The laws of a world can be changed freely in the Sandbox. In the game modes their page stays shut until the player allows cheats, and the world is marked.

## Bent laws

The laws are meant to be true to life. A game may bend a few of them for better play, only in `src/sim/bends.ts`, and only for the mode named there. The page of laws tells the player.

The Pantheon bends some: people change their faith sooner, more goes wrong that a god could mend, courts plot more, small gods are heard better than large ones, and people pray and rivals bargain 1.8 times as often. Measured with `scripts/pace.ts` on three worlds with a careful player: 9.2 questions a century instead of 6.0, and at worst 20 years without one instead of 33. The lead changes as often as before, and a game lasts about 350 years.
