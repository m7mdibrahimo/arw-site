import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fixHalfEnglishNames, checkArticle } from "../scripts/news-qa.ts";
import { datedColumnTitle } from "../scripts/fightful-watcher.ts";

const TITLE = "عرض WWE NXT: ثلاثة أمور كرهناها وثلاثة أمور أحببناها";
const RAW = "WWE NXT - 12/15/2026: 3 Things We Hated & 3 Things We Loved";
const URL = "https://www.wrestlinginc.com/2347641/wwe-nxt-december-15-2026-3-things-hated-loved-opinion-review";

test("a long glossary name left half in English is completed (#1706)", () => {
  assert.equal(fixHalfEnglishNames("المواجهة الثلاثية بين فريق لوس بيروس del Mal وفريق بيرثرايت"), "المواجهة الثلاثية بين فريق لوس بيروس ديل مال وفريق بيرثرايت");
  assert.equal(fixHalfEnglishNames("فاز Los Perros ديل مال"), "فاز لوس بيروس ديل مال");
  for (const ok of ["فاز لوس بيروس ديل مال", "فاز Los Perros del Mal على الفريق", "عرض AEW Dynamite الأخير"]) assert.equal(fixHalfEnglishNames(ok), ok);
});

test("the weekly column takes its show's day instead of being refused (#1706)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "col-"));
  assert.equal(datedColumnTitle(TITLE, RAW, URL, dir), TITLE);
  fs.writeFileSync(path.join(dir, "a.md"), `---\ntitle: ${JSON.stringify(TITLE)}\n---\n`);
  assert.equal(datedColumnTitle(TITLE, RAW, URL, dir), `${TITLE} (15 ديسمبر)`);
  // a re-posted news story is still a duplicate
  assert.equal(datedColumnTitle(TITLE, "Cody Rhodes Returns (12/15)", URL, dir), TITLE);
  const codes = checkArticle(`${TITLE} (15 ديسمبر)`, "نص", [], {}).filter(i => i.code === "title_date_not_in_body");
  for (const c of codes) assert.equal(c.excerpt, "15 ديسمبر"); // the pipeline lets the source's own day through
});
