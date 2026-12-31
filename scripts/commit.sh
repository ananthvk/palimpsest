#!/bin/bash
# Checks the types, commits everything and pushes to main. It does not deploy: a push changes nothing on the live site.
# To deploy, when the owner asks for it: npm run deploy
# Usage: bash scripts/commit.sh "Title" "What changed and why"
# Lines to put under every message, such as who wrote it, go into the variable TRAILERS.
set -e
cd "$(dirname "$0")/.."
title="$1"
why="$2"
[ -n "$title" ] && [ -n "$why" ] || { echo 'Give a title and a description.'; exit 1; }
npx tsc --noEmit -p .
git add -A

message="$title

$why"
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
echo "$(git log -1 --format='%h %s') (pushed, not deployed)"
