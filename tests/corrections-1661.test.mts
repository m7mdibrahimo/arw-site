import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1661: أخبار 2026-12-15.
test("«تردرت» is a typo for «ترددت»", () => {
  assert.equal(applyCorrections("ليس بسبب الإصابة كما تردرت في التقارير"), "ليس بسبب الإصابة كما ترددت في التقارير");
});

test("an accusative noun takes an accusative «مستقلا»", () => {
  assert.equal(applyCorrections("رغم تخصيص منصة Netflix قسما مستقل لها"), "رغم تخصيص منصة Netflix قسما مستقلا لها");
  assert.equal(applyCorrections("أصبح عرضا مستقلا"), "أصبح عرضا مستقلا");
  assert.equal(applyCorrections("هذا مستقل"), "هذا مستقل");
});
