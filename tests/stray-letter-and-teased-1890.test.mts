// INCIDENTS #1890: a stray Latin letter, «w/», and a wrestler's own tease told as «تقارير».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, teasedByHimselfNotReports } from "../scripts/news-qa.ts";

const fix = (s: string) => { const r: any = applyCorrections(autoFix(s)); return typeof r === "string" ? r : r.text; };

test("one Latin letter between Arabic words goes, and a team are «أبطال»", () => {
  assert.equal(fix("مرسيدس موني، وبطل d العالم للفرق ذا يانغ باكس"), "مرسيدس موني، وأبطال العالم للفرق ذا يانغ باكس");
  assert.equal(autoFix("فاز بلقب AEW في العرض"), "فاز بلقب AEW في العرض");
});

test("«MyWorld w/», «انتشارات الاتحاد»", () => {
  assert.equal(fix("خلال بودكاست MyWorld w/ جيف جاريت"), "خلال بودكاست My World مع جيف جاريت");
  assert.equal(fix("وتخدم انتشارات الاتحاد عالميا"), "وتخدم انتشار الاتحاد عالميا");
});

test("what the wrestler teased is not «تقارير»", () => {
  const ar = "بينما لمحت تقارير إلى إمكانية عودة براين دانيلسون إلى الحلبة في عرض AEW Revolution.";
  const out = teasedByHimselfNotReports(ar, "Danielson also teased a return to the ring at Revolution.");
  assert.equal(out, "بينما ألمح براين دانيلسون إلى إمكانية عودته إلى الحلبة في عرض AEW Revolution.");
  assert.equal(teasedByHimselfNotReports(ar, "Reports say Danielson teased a return."), ar);
});
