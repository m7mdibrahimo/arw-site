// INCIDENTS #2011 — Darby Allin's "get the hell out" reached the site as «فالعن نفسك واخرج».
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { lessonsForSource } from "../scripts/editorial";

test("rude English idioms are written as what they mean, not word for word", () => {
  assert.equal(applyCorrections("إذا لم تكن هنا للسبب الصحيح، فالعن نفسك واخرج."), "إذا لم تكن هنا للسبب الصحيح، فارحل من هنا.");
  assert.equal(applyCorrections("لكننا قمنا الآن بتنظيف كل هؤلاء الأشخاص أساسا"), "لكننا تخلصنا الآن من كل هؤلاء الأشخاص");
  assert.equal(applyCorrections("قمنا بتنظيف الحلبة بعد النزال"), "قمنا بتنظيف الحلبة بعد النزال");
  const hints = lessonsForSource("Now we've washed out all those people essentially. If you're not here for the right cause, get the hell out.");
  assert.match(hints, /فارحل من هنا/);
  assert.match(hints, /تخلصنا من كل هؤلاء/);
});
