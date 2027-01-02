import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("the arena is never «الساعة», and a past «أجرى» is spelled so (#2044)", () => {
  assert.equal(applyCorrections("وأخبره بأنه ممنوع من دخول الساعة تحت أي ظرف."), "وأخبره بأنه ممنوع من دخول الصالة تحت أي ظرف.");
  assert.equal(applyCorrections("أجري بايرون ساكستون مقابلة خلف الكواليس مع شايلو هيل."), "أجرى بايرون ساكستون مقابلة خلف الكواليس مع شايلو هيل.");
  for (const s of ["يبدأ العرض الساعة 8 مساء.", "قال إنه يريد أن أجري معه مقابلة.", "أجري الآن مقابلة معه.", "أجري مؤخرا حوارا معه."]) assert.equal(applyCorrections(s), s);
});

test("one tag team title, never a dual nor the same title twice (#2044)", () => {
  const want = "نزال لتحديد المنافس الأول على بطولة WWE للفرق";
  for (const t of ["بطولتي WWE للفرق", "بطولات WWE للفرق", "بطولة WWE للفرق وبطولة WWE للفرق"])
    assert.equal(applyCorrections("نزال لتحديد المنافس الأول على " + t), want);
  for (const s of ["تاريخ بطولات WWE للفرق طويل.", "توحيد بطولة WWE للفرق وبطولة العالم للفرق."]) assert.equal(applyCorrections(s), s);
});
