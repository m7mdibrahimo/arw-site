import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

// INCIDENTS #1607: TLC = «طاولات وسلالم وكراسي»، و«T ضمن» (حرف لاتيني لوحده أول الفقرة).
test("TLC wording is corrected", () => {
  assert.equal(applyCorrections("تدافع عن لقبها في نزال طاولات وسلال وسلاسل يوم 12 ديسمبر."), "تدافع عن لقبها في نزال طاولات وسلالم وكراسي يوم 12 ديسمبر.");
  assert.equal(applyCorrections("نزال الطاولات والسلال والكراسي"), "نزال الطاولات والسلالم والكراسي");
  assert.equal(applyCorrections("نزال طاولات وسلالم وكراسي"), "نزال طاولات وسلالم وكراسي");
});

test("a lone Latin letter opening a paragraph is caught", () => {
  const t = "لوغان بول يقدم تحية جديدة لروح الراحل برونسون ريد";
  assert.ok(checkArticle(t, "قدم لوغان بول تحية جديدة.\n\nT ضمن الفيديو مقطع تكريمي خاص.").some((i) => i.code === "stray_latin_letter"));
  assert.ok(!checkArticle(t, "قدم لوغان بول تحية جديدة.\n\nتضمن الفيديو مقطعا تكريميا خاصا عبر منصة X الشهيرة.").some((i) => i.code === "stray_latin_letter"));
});
