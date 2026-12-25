import { test } from "node:test";
import assert from "node:assert/strict";
import { diedInstantlyNotInSource, applyCorrections } from "../scripts/news-qa.ts";

const source = "The accident killed 25-year-old AAA wrestler Centella and injured nine others.";
const story = "ما أسفر عن وفاة مصارعة اتحاد AAA سينتيلا، البالغة من العمر 25 عاما، على الفور وإصابة عدد من زملائها.";

test("a death is not «على الفور» unless the source says so (#1870)", () => {
  assert.equal(diedInstantlyNotInSource(story, source), "ما أسفر عن وفاة مصارعة اتحاد AAA سينتيلا، البالغة من العمر 25 عاما وإصابة عدد من زملائها.");
  assert.equal(diedInstantlyNotInSource(story, "She died at the scene."), story);
  assert.equal(diedInstantlyNotInSource("توقف النزال على الفور بعد الإصابة.", source), "توقف النزال على الفور بعد الإصابة.");
  assert.equal(diedInstantlyNotInSource("أعلن الاتحاد وفاة المصارع. وتوقف العرض على الفور.", source), "أعلن الاتحاد وفاة المصارع. وتوقف العرض على الفور.");
});

test("«الجدل» is masculine (#1870)", () => {
  assert.equal(applyCorrections("الرد على الجدل المثارة حول الاتهامات"), "الرد على الجدل المثار حول الاتهامات");
  assert.equal(applyCorrections("الجدل المثار حولها"), "الجدل المثار حولها");
});
