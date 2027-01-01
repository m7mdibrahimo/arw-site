import { test } from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits } from "../scripts/editorial.ts";
import { sourceGivesDay } from "../scripts/news-qa.ts";
import { parse } from "../scripts/fix-articles.ts";

const story = { title: "نتائج عرض NOAH", body: "فاز تشين بنزال NOAH The Rumble الذي شارك فيه كينتا.\n\nهزم أوزاوا خصمه يوشيتاتسو.\n\n🏆 **الفائز:** أوزاوا", tags: [] };
const edit = (find: string, replace: string) => applyProofEdits(story, [{ field: "body", find, replace, reason: "تصحيح اسم المصارع حسب المصدر" } as any]).article.body;

test("a right one-word name is not respelled or swapped without the source (INCIDENTS #2018)", () => {
  assert.equal(edit("أوزاوا", "إيزووا"), story.body);
  assert.equal(edit("تشين بنزال NOAH The Rumble", "أوساوا بنزال NOAH The Rumble"), story.body);
});

test("other small fixes around the name still go through", () => {
  assert.match(edit("هزم أوزاوا خصمه", "هزم أوزاوا منافسه"), /هزم أوزاوا منافسه/);
});

test("a results story's own source gives the day of its headline", () => {
  assert.equal(sourceGivesDay("https://x.com/noah-results-12-31-26-new-champion/", 31, "ديسمبر"), true);
  assert.equal(sourceGivesDay("https://x.com/noah-results-12-31-26-new-champion/", 30, "ديسمبر"), false);
  assert.equal(sourceGivesDay("https://x.com/results-2026-12-31/", 26, "ديسمبر"), false);
  assert.match(parse(`---\ntitle: "أ"\ndate: 2026-12-31\nsource_title: "NOAH Results (12/31/26)"\n---\nنص`)!.source, /12\/31\/26/);
});
