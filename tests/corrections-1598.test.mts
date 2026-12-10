import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1598: أخطاء أخبار رود دوغ وAEW Collision وContinental Classic.
test("past-tense «ضمت … كل من» becomes «كلا من»", () => {
  assert.equal(applyCorrections("وضمت قائمة رود دوغ كل من براد أرمسترونغ"), "وضمت قائمة رود دوغ كلا من براد أرمسترونغ");
  assert.equal(applyCorrections("انضمت إلى الفريق كل من بايلي وليف"), "انضمت إلى الفريق كل من بايلي وليف");
});
test("«النزالات الخمس» takes the masculine-noun number form", () => {
  assert.equal(applyCorrections("بالإضافة إلى النزالات الخمس، سيشهد العرض"), "بالإضافة إلى النزالات الخمسة، سيشهد العرض");
  assert.equal(applyCorrections("النزالات الخمسة"), "النزالات الخمسة");
  assert.equal(applyCorrections("المهووس بالنزالات الخمس نجوم"), "المهووس بالنزالات الخمس نجوم");
});
test("typos and wrong words", () => {
  assert.equal(applyCorrections("فلا أعري، هل هو"), "فلا أدري، هل هو");
  assert.equal(applyCorrections("بينما تدافع ثنائي راثلاندر"), "بينما يدافع ثنائي راثلاندر");
  assert.equal(applyCorrections("لأول مرة في عرض صاندانس"), "لأول مرة في صاندانس");
});
