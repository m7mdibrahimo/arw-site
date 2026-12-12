import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1630: three wording slips of 2026-12-12.
test("the duo takes a singular verb", () => {
  assert.equal(applyCorrections("وكان الثنائي قد غادروا اتحاد TNA"), "وكان الثنائي قد غادر اتحاد TNA");
  assert.equal(applyCorrections("الثنائي سجلوا فوزا"), "الثنائي سجل فوزا");
});
test("each faces the other, no mixed gender", () => {
  assert.equal(applyCorrections("أن تواجه كل منهم الأخرى"), "أن تواجه كل واحدة منهن الأخرى");
});
test("ended the segment", () => {
  assert.equal(applyCorrections("واختم المشهد بضربة رأس"), "واختتم المشهد بضربة رأس");
});
test("John Cena Classic stays feminine after «التي»", () => {
  assert.equal(applyCorrections("بطولة جون سينا الكلاسيكية، التي سيقام يوم 14 ديسمبر"), "بطولة جون سينا الكلاسيكية، التي ستقام يوم 14 ديسمبر");
  assert.equal(applyCorrections("بطولة جون سينا الكلاسيكية سيقام"), "بطولة جون سينا الكلاسيكية ستقام");
});
