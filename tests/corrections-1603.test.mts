import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1603: «أن ستقوم» — بعد «أن» المضارع من غير «س».
test("«أن» + future prefix is corrected", () => {
  assert.equal(applyCorrections("تشير التفاصيل إلى أن ستقوم WWE بتسجيل الحدث."), "تشير التفاصيل إلى أن تقوم WWE بتسجيل الحدث.");
  assert.equal(applyCorrections("أكد أن سيكون العرض كبيرا وأن سيتم الإعلان قريبا."), "أكد أن يكون العرض كبيرا وأن يتم الإعلان قريبا.");
  assert.equal(applyCorrections("قال أن ستيف أوستن حاضر."), "قال أن ستيف أوستن حاضر.");
  assert.equal(applyCorrections("ذكر أن سيث رولينز سيعود."), "ذكر أن سيث رولينز سيعود.");
});
