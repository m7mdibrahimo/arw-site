// INCIDENTS #1989 — «إلى جانب نشرت WWE», «لا يجب أن تتوقع», and a confirmed correction held back by an everyday phrase.
import test from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, editIsAnImprovement } from "../scripts/editorial";
import { applyCorrections, nounAfterPreposition, shouldNotIsForbidding } from "../scripts/news-qa";

test("a preposition takes the noun, not the past verb", () => {
  assert.equal(applyCorrections("إلى جانب نشرت WWE قائمة لأبرز 10 لقطات"), "إلى جانب نشر WWE قائمة لأبرز 10 لقطات");
  assert.equal(nounAfterPreposition("وبعد أعلنت شركة AEW عن النزال"), "وبعد إعلان شركة AEW عن النزال");
  for (const ok of ["وفيما بعد نشرت WWE قائمة", "كما قالت من قبل أعلنت WWE", "كما نشرت WWE قائمة", "بعد أن نشرت WWE قائمة"]) assert.equal(nounAfterPreposition(ok), ok);
});
test("the copy editor's edit is mended in its sentence", () => {
  const r = applyProofEdits({ title: "خبر", body: "تلميحات من الفريق، إلى جانب نشر اتحاد WWE قائمة لأبرز 10 لقطات.", tags: [] }, [{ field: "body", find: "نشر اتحاد WWE", replace: "نشرت WWE", reason: "" }], "WWE Top 10");
  assert.doesNotMatch(r.article.body, /إلى جانب نشرت/);
});
test("«shouldn't» forbids, «doesn't have to» does not", () => {
  assert.equal(shouldNotIsForbidding("الجماهير لا يجب أن تتوقع عودته", "fans shouldn’t expect him"), "الجماهير يجب ألا تتوقع عودته");
  assert.equal(shouldNotIsForbidding("لا يجب أن تكون الأمور هكذا", "it doesn't have to be this way, and you shouldn't worry"), "لا يجب أن تكون الأمور هكذا");
});
test("a confirmed correction may replace an everyday phrase, never a known name", () => {
  const find = "كشفت تقارير صحفية أن هيرتسوغ ستستمر في الظهور", replace = "كشف موقع Fightful Select أن هيرتسوغ ستستمر في الظهور";
  assert.equal(editIsAnImprovement(find, replace, true), true);
  assert.equal(editIsAnImprovement("فاز فريق ذا يانغ باكس بالنزال أمس", "فاز فريق يانغ باكس بالنزال أمس", true), false);
});
