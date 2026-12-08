import { test } from "node:test";
import assert from "node:assert/strict";
import { readStored } from "../media-worker/src/index.ts";
import { picturesToStore } from "../scripts/media-store.ts";

const bucket = (get: (k: string) => any) => ({ get: async (k: string) => get(k) } as any);

test("#1572 a picture read survives one R2 hiccup", async () => {
  let n = 0;
  const env: any = { MEDIA: bucket(() => { if (n++ === 0) throw new Error("internal error (10001)"); return { key: "ok" }; }) };
  assert.deepEqual(await readStored(env, "content/images/a.jpg"), { key: "ok" });
});

test("#1572 when R2 keeps failing the backup bucket serves the picture", async () => {
  const env: any = { MEDIA: bucket(() => { throw new Error("10001"); }), MEDIA_BACKUP: bucket(() => ({ key: "from-backup" })) };
  assert.deepEqual(await readStored(env, "content/images/a.jpg"), { key: "from-backup" });
});

test("#1572 a missing file is still null, not an error", async () => {
  const env: any = { MEDIA: bucket(() => null), MEDIA_BACKUP: bucket(() => null) };
  assert.equal(await readStored(env, "content/images/none.jpg"), null);
});

test("#1572 only pictures a story or data file uses are stored; reels always are", () => {
  const used = new Set(["content/images/a.jpg"]);
  const r = picturesToStore(["content/images/a.jpg", "content/images/b.jpg", "dist/videos/reel-x.mp4"], used);
  assert.deepEqual(r.store, ["content/images/a.jpg", "dist/videos/reel-x.mp4"]);
  assert.deepEqual(r.unused, ["content/images/b.jpg"]);
});

import fs from "node:fs";
import { headlineFlaws } from "../scripts/fightful-watcher.ts";
import { BLOCKING_QA_CODES, RETRYABLE_QA_CODES } from "../scripts/news-qa.ts";

test("#1572 a headline that hides the wrestler («أسطورة WWE يلمح…») is flagged, blocks and is retried", () => {
  assert.deepEqual(headlineFlaws("أسطورة WWE يلمح إلى العودة من الاعتزال من أجل نزال ري ميستيريو الأخير"), ["vague_title_subject"]);
  assert.deepEqual(headlineFlaws("جي بي إل يلمح إلى العودة من الاعتزال من أجل نزال ري ميستيريو الأخير"), []);
  assert.ok(BLOCKING_QA_CODES.includes("vague_title_subject") && RETRYABLE_QA_CODES.includes("vague_title_subject"));
  const src = fs.readFileSync("scripts/fightful-watcher.ts", "utf8");
  assert.match(src, /headlineFlaws\(winningRaw\)\.length && Array\.isArray\(parsed\.candidates\)/);
});

test("#1572 workflows ride out short outages", () => {
  const expire = fs.readFileSync(".github/workflows/expire-news.yml", "utf8");
  assert.match(expire, /git reset -q --hard HEAD\n\s+git pull --rebase/);
  const build = fs.readFileSync(".github/workflows/site-build.yml", "utf8");
  assert.match(build, /for TRY in 1 2 3 4 5 6; do/);
  const fast = fs.readFileSync("scripts/fast-lane.mjs", "utf8");
  assert.match(fast, /for \(let i = 0; i < 5; i\+\+\)[\s\S]{0,300}ACTIONS_ID_TOKEN|audience=\$\{AUDIENCE\}[\s\S]{0,400}setTimeout/);
});

test("#1572 the old «مدبلج للعربي» library addresses redirect to the commentary pages", () => {
  const r = fs.readFileSync("_redirects", "utf8");
  assert.match(r, /^\/library\/wwe-raw-مدبلج-للعربي\/\* \/library\/wwe-raw-تعليق-للعربي\/:splat 301!$/m);
});
