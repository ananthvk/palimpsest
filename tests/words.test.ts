// Every sentence stands in one place, and whoever looks for a word in a sentence can still find one that has it.
import { describe, expect, it } from 'vitest';
import { kept, saidTwice, textsIn } from '../scripts/said-twice';
import * as endings from '../src/sim/words/endings';

describe('the words of the game', () => {
  it('stand in one place each', () => {
    // When this fails: give the sentence a name in src/words or src/sim/words and read it from there. See handbook/words.md.
    expect(saidTwice(kept(), 4).map(([text, at]) => `${text} | ${at.join(' ')}`)).toEqual([]);
  });

  it('still hold what the patterns look for', () => {
    const said = [...textsIn(kept().filter(f => f.startsWith('src/sim/')))].map(([text]) => text);
    const patterns = [...Object.values(endings.DIED), endings.LIVED_ON];
    const looked = patterns.flatMap(p => p.source.replace(/^\^?\(?|\)$/g, '').split('|'));
    const lost = [...new Set(looked)].filter(word => !said.some(text => text.includes(word)));
    expect(lost).toEqual([]);
  });
});
