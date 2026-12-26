// INCIDENTS #1879: "longest reigning champion" written as «الأكثر احتفاظا باللقب» (reads as most times), and a list with no colon.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("longest reigning is «الأطول احتفاظا»", () => {
  assert.equal(applyCorrections("بطلة الولايات المتحدة للسيدات في WWE الأكثر احتفاظا باللقب"), "بطلة الولايات المتحدة للسيدات في WWE الأطول احتفاظا باللقب");
  const times = "المصارع الأكثر احتفاظا باللقب بواقع سبع مرات";
  assert.equal(applyCorrections(times), times);
});

test("a list of defences gets its colon", () => {
  assert.equal(applyCorrections("مرتين فقط خلال هذه الفترة الأولى ضد بايج يوم 24 أغسطس والثانية يوم 4 ديسمبر"), "مرتين فقط خلال هذه الفترة: الأولى ضد بايج يوم 24 أغسطس والثانية يوم 4 ديسمبر");
  const one = "خسر خلال فترته الأولى ضد بايج";
  assert.equal(applyCorrections(one), one);
});
