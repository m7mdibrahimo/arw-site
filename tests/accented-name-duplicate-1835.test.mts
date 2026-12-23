import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findLikelyDuplicateStory } from "../scripts/fightful-watcher.ts";
import { applyCorrections, isJunkTag, nameTheProgramme } from "../scripts/news-qa.ts";

test("a name with an accent matches the plain address of the other source (#1835)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "news-"));
  const slug = "sombra-del-dragons-death-not-linked-fatal-car-crash-that-killed-aaa-wrestler-centella";
  fs.writeFileSync(path.join(dir, "a.md"), `---\ntitle: "x"\ndate: ${new Date().toISOString()}\nsource_url: "https://www.ringsidenews.com/${slug}/"\n---\n`);
  assert.equal(findLikelyDuplicateStory("Sombra del Dragón Passes Away", 24, dir).matchedFile, "a.md");
  assert.equal(findLikelyDuplicateStory("Místico Retains His Title In Arena México", 24, dir).isDuplicate, false);
  fs.rmSync(dir, { recursive: true });
});

test("an outlet with a number in its name, and «مقابلة صحفية جديدة» (#1835)", () => {
  const src = "While speaking to Fox 32 Chicago in a new interview, Orange Cassidy spoke about the insane things.";
  assert.equal(nameTheProgramme("وفي مقابلة صحفية جديدة، علق كاسيدي.", src), "وفي مقابلة مع Fox 32 Chicago، علق كاسيدي.");
});

test("wording and tags (#1835)", () => {
  assert.equal(applyCorrections("أفادت تقارير صحفية صادرة عن قناة TV Azteca Deportes بوفاة سومبرا دل دراغون."), "أفادت قناة TV Azteca Deportes بوفاة سومبرا ديل دراغون.");
  assert.equal(applyCorrections("أجواء قاسية في كواليس تبديل الملابس وتعامل برزانة تامة."), "أجواء قاسية في غرفة الملابس وتعامل بهدوء.");
  assert.equal(isJunkTag("Pro Wrestling"), true);
  assert.equal(isJunkTag("Wrestling"), true);
  assert.equal(isJunkTag("F1RST Wrestling"), false);
});
