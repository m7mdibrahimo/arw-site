// A news run edited files that were deleted on main meanwhile: its push failed 8 times (INCIDENTS #1789)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { applyCorrections } from "../scripts/news-qa.ts";

const ROOT = path.resolve(import.meta.dirname, "..");

test("the remote side wins every conflict, a deleted file too, and the run's new story is pushed", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pull-keep-"));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null",
    GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com" };
  for (const k of Object.keys(env)) if (/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX)$/.test(k)) delete (env as any)[k];
  const git = (cwd: string, ...a: string[]) => execFileSync("git", a, { cwd, env, encoding: "utf8", stdio: "pipe" });
  const write = (r: string, f: string, s: string) => fs.writeFileSync(path.join(dir, r, f), s);
  try {
    git(dir, "init", "-q", "--bare", "-b", "main", "origin.git");
    git(dir, "clone", "-q", "origin.git", "a");
    git(path.join(dir, "a"), "checkout", "-q", "-B", "main");
    write("a", "عرض [1] تعليق.json", "old\n"); write("a", "watcher-state.json", '{"processedIds":[]}');
    git(path.join(dir, "a"), "add", "-A"); git(path.join(dir, "a"), "commit", "-qm", "base");
    git(path.join(dir, "a"), "push", "-q", "origin", "main");
    git(dir, "clone", "-q", "origin.git", "bot");

    git(path.join(dir, "a"), "rm", "-q", ":(literal)عرض [1] تعليق.json"); write("a", "watcher-state.json", '{"processedIds":[1]}');
    git(path.join(dir, "a"), "commit", "-qam", "delete"); git(path.join(dir, "a"), "push", "-q", "origin", "main");

    write("bot", "عرض [1] تعليق.json", "edited\n"); write("bot", "watcher-state.json", '{"processedIds":[2]}'); write("bot", "story.md", "new\n");
    git(path.join(dir, "bot"), "add", "-A"); git(path.join(dir, "bot"), "commit", "-qm", "news");
    // exactly what the workflow does: its own pull fails, then it calls the state merge
    const bot = path.join(dir, "bot");
    execFileSync("bash", ["-c", "git pull --rebase -X ours origin main || (git rebase --abort 2>/dev/null || true; git pull -X ours --no-edit origin main) || true"], { cwd: bot, env, stdio: "pipe" });
    assert.throws(() => git(bot, "merge-base", "--is-ancestor", "origin/main", "HEAD"));
    fs.writeFileSync(path.join(dir, "saved.json"), '{"processedIds":[2]}');
    execFileSync(path.join(ROOT, "node_modules", ".bin", "tsx"), [path.join(ROOT, "scripts", "merge-watcher-state.ts"), path.join(dir, "saved.json"), "watcher-state.json"],
      { cwd: bot, env: { ...env, GITHUB_ACTIONS: "true" }, stdio: "pipe" });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(bot, "watcher-state.json"), "utf8")).processedIds, [1, 2]);
    git(bot, "commit", "-qam", "state");
    git(path.join(dir, "bot"), "push", "-q", "origin", "main");

    assert.deepEqual(git(path.join(dir, "bot"), "ls-tree", "--name-only", "origin/main").trim().split("\n"), ["story.md", "watcher-state.json"]);
    assert.equal(git(path.join(dir, "bot"), "status", "--porcelain"), "");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("the three news workflows merge the state right after their pull", () => {
  for (const f of ["fightful-watcher", "ringsidenews-watcher", "wrestlinginc-watcher"]) {
    const y = fs.readFileSync(path.join(ROOT, ".github", "workflows", `${f}.yml`), "utf8");
    assert.match(y, /git pull --rebase[^\n]*\n\s*npx tsx scripts\/merge-watcher-state\.ts \S+ watcher-state\.json/, f);
  }
});

test("«وكتبت بين علامتي تنصيص:» is an instruction, not news text", () => {
  assert.equal(applyCorrections("وكتبت بين علامتي تنصيص: «شكرا»."), "وكتبت: «شكرا».");
});
