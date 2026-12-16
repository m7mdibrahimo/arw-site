import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixPreviousRatingDay } from "../scripts/news-qa.ts";

test("INCIDENTS #1728: the earlier rating belongs to the week before, not to «last Friday»", () => {
  assert.equal(fixPreviousRatingDay("متراجعا عن تقييم 0.28 الذي سجله العرض يوم الجمعة الماضي. يذكر"), "متراجعا عن تقييم 0.28 الذي سجله العرض في الأسبوع السابق. يذكر");
  assert.equal(fixPreviousRatingDay("عن معدل 0.16 الذي سجله العرض في الأسبوع الماضي."), "عن معدل 0.16 الذي سجله العرض في الأسبوع السابق.");
  const other = "بعد الهجوم الذي تعرض له يوم الجمعة الماضي.";
  assert.equal(fixPreviousRatingDay(other), other);
});

test("INCIDENTS #1728: Chris Tubbs and Facebook", () => {
  assert.equal(applyCorrections("مع كريس توبس على فيس بوك وفيس بوك"), "مع كريس تابس على فيسبوك وفيسبوك");
});
