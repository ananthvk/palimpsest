// The page of all laws for the handbook, written from the same table that the game's own page of laws is made from.
import { RULES, type Rule } from '../sim/rules/list';

const only = (r: Rule) =>
  [
    r.core && 'cannot be switched off',
    r.off && 'off until switched on',
    r.needs && `only in worlds with ${r.needs === 'made up' ? 'a nature of their own' : r.needs === 'souls' ? 'souls' : r.needs}`,
  ].filter(Boolean);

/** Every law with its key, what it does and the numbers that can be set, as Markdown. */
export function lawsPage(): string {
  const all = Object.entries(RULES) as [string, Rule][];
  const out = [
    '# Every law',
    '',
    `Written by \`npx tsx scripts/laws-page.ts\` from \`src/sim/rules/list.ts\`. Do not edit it by hand. There are ${all.length} laws. The code word is the key in that table and in \`src/sim/step.ts\`. A number is read with \`num(w, 'key.name')\`, and can be set on the page of laws in the game.`,
  ];
  for (const group of [...new Set(all.map(([, r]) => r.group))]) {
    out.push('', `## ${group}`);
    for (const [key, r] of all.filter(([, q]) => q.group === group)) {
      const notes = only(r);
      out.push('', `**${r.name}** (\`${key}\`${notes.length ? `, ${notes.join(', ')}` : ''}). ${r.says}.`);
      const nums = Object.entries(r.nums ?? {});
      if (nums.length) out.push('');
      for (const [name, [least, most, usual, what]] of nums)
        {out.push(`- \`${name}\` ${usual}, from ${least} to ${most}. ${what}`);}
    }
  }
  return `${out.join('\n')}\n`;
}
