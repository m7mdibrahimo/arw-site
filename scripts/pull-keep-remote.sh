#!/usr/bin/env bash
# Puts this run's commit on top of the newest origin/<branch>; on any conflict the remote copy wins.
# «-X ours» settles two edits of one file, but not «deleted there, edited here»: the rebase stopped, the fallback
# «git pull» refused divergent branches, and all 8 push attempts failed on the same file (INCIDENTS #1789).
#   bash scripts/pull-keep-remote.sh [branch]
set -u
BRANCH="${1:-main}"
export GIT_EDITOR=true
in_rebase() { [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ]; }

git pull --rebase -X ours origin "$BRANCH" && exit 0

for _ in {1..20}; do
  in_rebase || break
  # In a rebase stage 2 is the remote side: there → keep it; not there → the remote deleted the file
  while IFS= read -r -d '' file; do
    if [ -n "$(git ls-files -u -- ":(literal)$file" | awk '$3 == 2')" ]; then
      git checkout --ours -- ":(literal)$file" && git add -- ":(literal)$file"
    else
      git rm -q -f --ignore-unmatch -- ":(literal)$file"
    fi
  done < <(git diff --name-only --diff-filter=U -z)
  if git diff --cached --quiet; then git rebase --skip; else git rebase --continue; fi
done
if in_rebase; then git rebase --abort; exit 1; fi
git merge-base --is-ancestor "origin/$BRANCH" HEAD && exit 0
git pull --no-rebase -X theirs --no-edit origin "$BRANCH" || { git merge --abort 2>/dev/null; exit 1; }
