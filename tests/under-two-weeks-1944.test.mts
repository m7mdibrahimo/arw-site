// INCIDENTS #1944: nine days told as «أسابيع قليلة», «متساءلة» and «ليعنا الله».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, underTwoWeeksNotFewWeeks } from "../scripts/news-qa.ts";

test("less than two weeks is not a few weeks", () => {
  const t = "بعد أسابيع قليلة من الجدل";
  assert.equal(underTwoWeeksNotFewWeeks(t, "Now, less than two weeks later, Trump has given her another reason"), "بعد أيام من الجدل");
  assert.equal(underTwoWeeksNotFewWeeks(t, "A few weeks later, she returned"), t);
  assert.equal(underTwoWeeksNotFewWeeks(t, "Hurt three weeks ago, she returned less than two weeks later"), t);
});

test("the misspelling and the two literal phrases are fixed", () => {
  assert.equal(applyCorrections("متساءلة عما يحدث، ومتساءلا عن السبب"), "متسائلة عما يحدث، ومتسائلا عن السبب");
  assert.equal(applyCorrections("ليعنا الله جميعا"), "كان الله في عوننا جميعا");
  assert.equal(applyCorrections("توابع الكراهية"), "تعليقات الكراهية");
  assert.equal(applyCorrections("متسائلة وتساءلت"), "متسائلة وتساءلت");
});
