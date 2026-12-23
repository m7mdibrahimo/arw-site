import { test } from "node:test";
import assert from "node:assert/strict";
import { newSubject, sameDeathStory, soundKey } from "../scripts/editorial.ts";
import { crossRunDuplicates } from "../scripts/cross-run-dedupe.ts";
import { applyCorrections } from "../scripts/news-qa.ts";

const post = "https://x.com/luchalibreaaa/status/2135526875908964642";
const ringside = { file: "a.md", title: "وفاة مصارعة اتحاد AAA Centella عن عمر 25 عاما بعد حادث سير في المكسيك", body: `أعلن اتحاد AAA وفاة Centella.\n\n${post}`, tags: ["AAA", "Centella"], date: Date.now() };
const fightful = { file: "b.md", title: "وفاة المصارعة سينتيلا", body: `توفيت سينتيلا يوم 22 ديسمبر.\n\n${post}`, tags: ["AAA", "سينتيلا", "ليدي شاني"], date: Date.now() };

test("one death from two sources with the same official post is one story, even when Gemini doesn't answer or says no (#1823)", async () => {
  for (const judge of [async () => null, async () => '{"duplicate_of": null, "reason": ""}']) {
    const hits = await crossRunDuplicates([fightful], [ringside], judge);
    assert.deepEqual(hits.map(h => [h.file, h.matchedFile]), [["b.md", "a.md"]]);
  }
  assert.equal(sameDeathStory({ title: "توني خان: عرض Dynamite سيكون تكريما لباك", body: post }, ringside), false);
  assert.equal(sameDeathStory({ title: "وفاة مصارع آخر", body: "https://x.com/a/status/1" }, ringside), false);
});

test("a name the other story left in English is not a new person (#1823)", () => {
  assert.equal(soundKey("سينتيلا"), soundKey("Centella"));
  assert.equal(newSubject(fightful, ringside), null);
  assert.equal(newSubject({ title: "كيماليتو يرثي سينتيلا", body: "", tags: ["كيماليتو"] }, ringside), "كيماليتو");
});

test("«المدعوة Centella» and «مجلة طوكيو سبورتس» (#1823)", () => {
  assert.equal(applyCorrections("مصارعة اتحاد AAA المدعوة Centella"), "مصارعة اتحاد AAA Centella");
  assert.equal(applyCorrections("الجمهور المدعو إلى العرض"), "الجمهور المدعو إلى العرض");
  assert.equal(applyCorrections("في مقابلة مع مجلة طوكيو سبورتس"), "في مقابلة مع صحيفة طوكيو سبورتس");
});
