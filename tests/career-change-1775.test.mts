import { test } from "node:test";
import assert from "node:assert/strict";
import { careerChangeNotInSource, applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1775
test("acting lessons are not a move to acting", () => {
  const t = "ام جيه اف يتعاون مع معلم تمثيل أسبوعيا للتحول إلى التمثيل";
  assert.equal(careerChangeNotInSource(t, "MJF Is Working With An Acting Teacher Every Week. MJF is doing the work to become a great actor."), "ام جيه اف يتعاون مع معلم تمثيل أسبوعيا");
  assert.equal(careerChangeNotInSource(t, "MJF is leaving wrestling to become an actor."), t);
  const other = "ام جيه اف يستعد للانتقال إلى WWE";
  assert.equal(careerChangeNotInSource(other, "MJF talks"), other);
});

test("the invented balance ending goes", () => {
  assert.equal(applyCorrections("قال إنه جاد.\n\nيواصل النجم تحقيق التوازن بين مسيرته في الحلبات وخطواته في السينما.").trim(), "قال إنه جاد.");
  const ok = "قال إنه جاد.\n\nيواصل النجم الاستعداد لعرض Worlds End.";
  assert.equal(applyCorrections(ok), ok);
});
