// Merges a watcher state file after `git pull --rebase -X ours` resolved a
// conflict in favour of the remote copy. All three news watchers write
// watcher-state.json (processPost → queryGemini bumps its API counter), so a
// concurrent run's remote copy used to silently replace this run's copy — and
// the IDs of articles this run had just published were lost. The next run then
// found those articles "unprocessed", rewrote them under a new title/URL and
// reset their social state, re-posting them to Telegram/Facebook (2026-09-24).
//   npx tsx scripts/merge-watcher-state.ts <saved-local-copy> <state-file>
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

export function mergeStates(local: any, remote: any): any {
  const ids: number[] = [...(remote.processedIds || [])];
  const seen = new Set(ids);
  for (const id of local.processedIds || []) if (!seen.has(id)) { ids.push(id); seen.add(id); }
  const merged: any = { ...remote, ...local, processedIds: ids.slice(-1000) };
  merged.lastChecked = [local.lastChecked, remote.lastChecked].filter(Boolean).sort().pop();
  if ("apiCallsToday" in local || "apiCallsToday" in remote) {
    merged.apiCallsToday = local.apiCallDate === remote.apiCallDate
      ? Math.max(Number(local.apiCallsToday) || 0, Number(remote.apiCallsToday) || 0)
      : (local.apiCallDate > remote.apiCallDate ? local.apiCallsToday : remote.apiCallsToday);
    merged.apiCallDate = [local.apiCallDate, remote.apiCallDate].filter(Boolean).sort().pop();
  }
  return merged;
}

/** Both bots' notes on the source stories: the newer note of each story wins, with the higher count of tries (the count
 *  decides how long a stuck story waits — INCIDENTS #1663). Newest 400, as noteOutcome keeps them. */
export function mergeOutcomes(local: Record<string, any>, remote: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...remote };
  for (const [link, mine] of Object.entries(local)) {
    const theirs = out[link];
    if (!theirs) { out[link] = mine; continue; }
    const newer = String(mine.at) >= String(theirs.at) ? mine : theirs;
    const tries = Math.max(mine.tries || 0, theirs.tries || 0);
    out[link] = tries ? { ...newer, tries, lastTry: [mine.lastTry, theirs.lastTry].filter(Boolean).sort().pop() } : newer;
  }
  return Object.fromEntries(Object.entries(out).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).slice(0, 400));
}

/** The workflow's own pull gives up when a file this run edited was deleted on main: this run's commit then still sits
 *  on the old main and every push is refused. Finish the job here, the remote copy winning (INCIDENTS #1789). */
export function finishPull(cwd = process.cwd()): boolean {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", "origin/main", "HEAD"], { cwd, stdio: "ignore" });
    return false;
  } catch { /* still behind main */ }
  execFileSync("bash", [path.join(__dirname, "pull-keep-remote.sh"), "main"], { cwd, stdio: "inherit" });
  return true;
}

if (require.main === module) {
  const [savedLocal, target] = process.argv.slice(2);
  if (process.env.GITHUB_ACTIONS && target === "watcher-state.json") {
    try { finishPull(); } catch (e) { console.error("pull not finished:", e); }
  }
  if (!fs.existsSync(savedLocal) || !fs.existsSync(target)) process.exit(0);
  try {
    const merged = mergeStates(JSON.parse(fs.readFileSync(savedLocal, "utf-8")), JSON.parse(fs.readFileSync(target, "utf-8")));
    fs.writeFileSync(target, JSON.stringify(merged, null, 2), "utf-8");
  } catch (e) { console.error("state merge skipped:", e); }
  // This run's notes as they were before the rebase (ORIG_HEAD): the remote copy wins the conflict and dropped them.
  if (target === "watcher-state.json") {
    try {
      const mine = JSON.parse(execFileSync("git", ["show", "ORIG_HEAD:watcher-outcomes.json"], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 32e6 }));
      let theirs: Record<string, any> = {};
      try { theirs = JSON.parse(fs.readFileSync("watcher-outcomes.json", "utf-8")); } catch { /* broken by the conflict: ours alone */ }
      fs.writeFileSync("watcher-outcomes.json", JSON.stringify(mergeOutcomes(mine, theirs), null, 1) + "\n", "utf-8");
    } catch { /* nothing was rebased */ }
  }
}
