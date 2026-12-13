import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1646: UFC 335 results and NXT TLC stories of 2026-12-13.
test("a no-contest line never invents «بسبب التدخل»", () => {
  assert.equal(applyCorrections("🤝 **النتيجة:** بلا نتيجة بسبب التدخل"), "🤝 **النتيجة:** بلا نتيجة");
});

test("a catchweight reads «وزن متفق عليه، N رطلا»", () => {
  assert.equal(applyCorrections("نزال فردي (وزن 222 رطل)"), "نزال فردي (وزن متفق عليه، 222 رطلا)");
  assert.equal(applyCorrections("نزال بوزن 190 رطلا"), "نزال بوزن 190 رطلا");
});

test("«Twice as nice» is not translated word for word", () => {
  assert.equal(applyCorrections("«مرتان بطعم أروع! يا له من أداء»"), "«المرة الثانية أجمل! يا له من أداء»");
});
