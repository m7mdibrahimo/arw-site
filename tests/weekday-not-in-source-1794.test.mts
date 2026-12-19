import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { weekdayNotInSource, applyCorrections } from "../scripts/news-qa.ts";
const { showSeoText } = createRequire(import.meta.url)("../lib/show-seo.cjs");

const SRC = "Nia Jax will go one-on-one with Tatum Paxley next week. “Christmas is coming on Friday and I'm going to give you a little early present.”";
test("a weekday the source doesn't name is refused", () => {
  assert.equal(weekdayNotInSource("بمناسبة أعياد الميلاد يوم الأربعاء.", SRC), "يوم الأربعاء");
  assert.equal(weekdayNotInSource("وتهزمها يوم الجمعة.", SRC), null);
});
test("a weekday beside its date, or a source without weekdays, is left alone", () => {
  assert.equal(weekdayNotInSource("يوم الأربعاء 16 ديسمبر", SRC), null);
  assert.equal(weekdayNotInSource("يوم الأربعاء", "The show airs on December 16."), null);
});
test("a heavy idiom is written simply", () => {
  assert.equal(applyCorrections("صب جام غضبه على أحد المصورين").trim(), "أفرغ غضبه في أحد المصورين");
});
test("an episode without an air date still gets the program's name in its Google title", () => {
  const s = showSeoText({ headline: "برنامج أشرطة توني ستورم - الحلقة 4 (السينما) مترجمة", title: "The Toni Storm Tapes Episode 4: Cinema", programName: "The Toni Storm Tapes", eventDate: "", day: "", isLatest: true, description: "برنامج أشرطة توني ستورم - الحلقة 4 (السينما) مترجمة بالكامل مع جميع الأحداث والتفاصيل." });
  assert.equal(s.title, "برنامج أشرطة توني ستورم - الحلقة 4 مترجمة كاملة — The Toni Storm Tapes");
  assert.equal(s.description, "برنامج أشرطة توني ستورم - الحلقة 4 مترجمة كاملة بالعربي على عرب راسلنج.");
});
