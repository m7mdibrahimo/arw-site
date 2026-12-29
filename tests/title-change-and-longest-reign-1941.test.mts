// INCIDENTS #1941: «تغيير في لقب …» as a headline, a title record told as a career best, «years to come» told as «soon».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, longestReignIsRecord, titleChangeSaid, yearsToComeNotSoon } from "../scripts/news-qa.ts";

test("a title change headline says the title has a new champion", () => {
  assert.equal(titleChangeSaid(applyCorrections("تغيير في لقب بطولة WWE United States للسيدات في تسجيلات عرض WWE SmackDown")), "بطولة الولايات المتحدة للسيدات تنتقل إلى بطلة جديدة في تسجيلات عرض WWE SmackDown");
  assert.equal(titleChangeSaid("تغيير لقب بطولة WWE للفرق في عرض WWE RAW"), "بطولة WWE للفرق تنتقل إلى أبطال جدد في عرض WWE RAW");
  for (const ok of ["تغيير في موعد عرض WWE RAW", "تغيير اسم بطولة AEW العالمية", "WWE يمنح داميان بريست بطولة الولايات المتحدة"]) assert.equal(titleChangeSaid(ok), ok);
});

test("longest reigning is the record of the title", () => {
  const src = "She became the longest-reigning Women’s US Champion during her run.";
  assert.equal(longestReignIsRecord("مسجلة أطول فترة احتفاظ ببطولة الولايات المتحدة للسيدات خلال مسيرتها في العرض.", src), "مسجلة أطول فترة احتفاظ ببطولة الولايات المتحدة للسيدات في تاريخ اللقب.");
  const career = "أطول فترة احتفاظ بلقب خلال مسيرتها";
  assert.equal(longestReignIsRecord(career, "the longest title reign of her career"), career);
});

test("years to come is not the near future", () => {
  assert.equal(yearsToComeNotSoon("نزالات عديدة في المستقبل القريب داخل اتحاد AEW", "hundreds of times in the years to come"), "نزالات عديدة في السنوات المقبلة داخل اتحاد AEW");
  assert.equal(yearsToComeNotSoon("في المستقبل القريب", "in the near future and in the years to come"), "في المستقبل القريب");
});

test("the title's name is in Arabic", () => {
  assert.equal(applyCorrections("بطولة United States Heavyweight"), "بطولة United States Heavyweight");
});
