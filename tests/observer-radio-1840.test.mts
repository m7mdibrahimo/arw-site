import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, isJunkTag, observerRadioNotReport } from "../scripts/news-qa.ts";

test("Meltzer on Wrestling Observer Radio is not «في تقرير صحفي» (#1840)", () => {
  const bad = "كشف ديف ميلتزر في تقرير صحفي أن ثلاثة مصارعين أبلغوه سرا برفضهم.";
  const src = "The conversation took place during the December 21 edition of Wrestling Observer Radio.";
  assert.equal(observerRadioNotReport(bad, src), "كشف ديف ميلتزر في برنامج Wrestling Observer Radio أن ثلاثة مصارعين أبلغوه سرا برفضهم.");
  for (const s of ["", "Dave Meltzer reported it.", src + " He also wrote it in the newsletter."]) assert.equal(observerRadioNotReport(bad, s), bad);
  const named = "وفي Wrestling Observer Radio، كشف ميلتزر في تقرير صحفي أن";
  assert.equal(observerRadioNotReport(named, src), named);
});

test("brainbuster, «The thing is» and the stipulation tag (#1840)", () => {
  assert.equal(applyCorrections("حركة البراينبستر من أعلى السلم"), "حركة البرين باستر من أعلى السلم");
  assert.equal(applyCorrections("وقال: «الأمر هو أنها رائعة»."), "وقال: «الحقيقة أنها رائعة».");
  assert.equal(applyCorrections("وقال: «الأمر هو أن الجمهور معنا»."), "وقال: «الحقيقة أن الجمهور معنا».");
  assert.equal(isJunkTag("تحديد المنافس الأول"), true);
  assert.equal(isJunkTag("كايل فليتشر"), false);
});
