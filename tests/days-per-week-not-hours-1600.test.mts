import { test } from "node:test";
import assert from "node:assert/strict";
import { fixTimeDuals, applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1600 — «rehab cut from three days a week to two» went live as «إلى ثماني وأربعين ساعة أسبوعيا».
test("two days counted per week stay days, not 48 hours", () => {
  assert.equal(fixTimeDuals("قلصت جلسات التأهيل من ثلاثة أيام إلى يومين أسبوعيا"), "قلصت جلسات التأهيل من ثلاثة أيام إلى اثنين أسبوعيا");
  assert.equal(fixTimeDuals("تتدرب يومين في الأسبوع"), "تتدرب اثنين من أيام الأسبوع");
  assert.equal(fixTimeDuals("ثلاثة أيام أسبوعيا إلى يومين"), "ثلاثة أيام أسبوعيا إلى اثنين");
  // a real span of two days is still converted as before
  assert.equal(fixTimeDuals("بعد يومين فقط من العرض"), "بعد ثماني وأربعين ساعة فقط من العرض");
});

test("«clearly limping» is never «عرقلته الواضحة»", () => {
  const out = applyCorrections("ورغم عرقلته الواضحة، رفض الاستسلام");
  assert.match(out, /عرجه الواضح/);
});
