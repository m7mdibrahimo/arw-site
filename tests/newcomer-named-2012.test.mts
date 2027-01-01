// INCIDENTS #2012 — «انضمام مصارع جديد إلى اتحاد AEW» hid Mustafa Ali's name, and the RAW tag titles were written as the WWE ones.
import test from "node:test";
import assert from "node:assert/strict";
import { newcomerNamed, worldTagTitleFromSource, applyCorrections } from "../scripts/news-qa";

const names = { "Mustafa Ali": "مصطفى علي", "Mike Bailey": "مايك بيلي", "Ricochet": "ريكوشيه", "Chad Gable": "تشاد غيبل" };
const title = "تعليق سبيدبول مايك بيلي على انضمام مصارع جديد إلى اتحاد AEW";
test("the headline names who joined, when the story names exactly one", () => {
  assert.equal(newcomerNamed(title, "تحدث مايك بيلي عن ظهور مصطفى علي الأول في اتحاد AEW.", names), "تعليق سبيدبول مايك بيلي على انضمام مصطفى علي إلى اتحاد AEW");
  assert.equal(newcomerNamed(title, "تحدث عن ظهور مصطفى علي وعن انضمام تشاد غيبل.", names), title);
  assert.equal(newcomerNamed(title, "تحدث مايك بيلي عن الاتحاد.", names), title);
  assert.equal(newcomerNamed("ظهرت نجمة جديدة في غيابك", "ظهور مصطفى علي", names), "ظهرت نجمة جديدة في غيابك");
});
test("the RAW tag titles keep their own name", () => {
  const src = "Then, 10 years later, we're Tag Team Champions together. They captured the WWE Raw Tag Team Championships by besting Matt Riddle.";
  assert.equal(worldTagTitleFromSource("انتزاع بطولة WWE للفرق من مات ريدل", src), "انتزاع بطولة RAW للفرق من مات ريدل");
  assert.equal(worldTagTitleFromSource("بطولة WWE للفرق", `${src} They later won the WWE Tag Team Championship.`), "بطولة WWE للفرق");
  assert.equal(worldTagTitleFromSource("بطولة WWE للفرق للسيدات", src), "بطولة WWE للفرق للسيدات");
});
test("«make some more magic» is good matches, not magic", () => {
  assert.equal(applyCorrections("عن حماسه لصنع المزيد من السحر معا"), "عن حماسه لتقديم المزيد من النزالات المميزة معا");
});
