#!/bin/bash
# Checks the types, commits everything and pushes to main. The site is built at most once in 30 minutes, because the owner
# looks at it every few hours: a commit in between carries [CF-Pages-Skip], which tells Cloudflare to leave it out. The
# next build has everything in it. A commit that touches only pages of text never starts a build.
# Usage: bash scripts/commit.sh "Title" "What changed and why" [live | hold]
#   live   build now, when the owner asks for it or when this is the last commit for a while
#   hold   do not build, for work that is half done
# Lines to put under every message, such as who wrote it, go into the variable TRAILERS.
set -e
cd "$(dirname "$0")/.."
title="$1"
why="$2"
when="${3:-auto}"
[ -n "$title" ] && [ -n "$why" ] || { echo 'Give a title and a description.'; exit 1; }
npx tsc --noEmit -p .
git add -A

# The last commit that was built, and what a visitor would notice since then.
built=$(git log -50 --format='%H' --invert-grep --fixed-strings --grep='[CF-Pages-Skip]' | head -1)
minutes=$(( ($(date +%s) - $(git log -1 --format=%ct "$built")) / 60 ))
changed=$(git diff --cached --name-only "$built" -- src public index.html package.json vite.config.ts | head -1)
if [ "$when" = auto ]; then
  if [ "$minutes" -ge 30 ] && [ -n "$changed" ]; then when=live; else when=hold; fi
fi
message="$title

$why"
[ "$when" = live ] || message="$message

[CF-Pages-Skip]"
[ -z "$TRAILERS" ] || message="$message

$TRAILERS"
git commit -qm "$message"
# Others push too, the benchmark among them. Its page is written from the files of its runs, so when two versions of the page
# meet, it is written again. Any other conflict is for whoever called this.
if ! git pull -q --rebase origin main; then
  [ -z "$(git diff --name-only --diff-filter=U | grep -v '^bench/v[0-9]*/README.md$')" ] || { echo 'Two changes meet in one place. Solve it, then git rebase --continue.'; exit 1; }
  npx tsx bench/run.ts --page
  git add bench
  GIT_EDITOR=true git rebase --continue
fi
git push -q origin HEAD:main
echo "$(git log -1 --format='%h %s') ($([ "$when" = live ] && echo 'the site is being built' || echo "no build, the last one was $minutes minutes ago"))"
