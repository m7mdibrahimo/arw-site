import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1652: «رئيس وعمليات التشغيل»، «نزال الثلاثي في»، «بطلة لل Divas».
test("round 2026-12-13 night fixes", () => {
  assert.equal(applyCorrections("مارك شابيرو، رئيس وعمليات التشغيل في شركة TKO"), "مارك شابيرو، الرئيس ومدير العمليات في شركة TKO");
  assert.equal(applyCorrections("مشيرة إلى أن نزال الثلاثي في WrestleMania 32"), "مشيرة إلى أن النزال الثلاثي في WrestleMania 32");
  assert.equal(applyCorrections("فاز فريق الثلاثي في النزال"), "فاز فريق الثلاثي في النزال");
  assert.equal(applyCorrections("دورها كبطلة لل Divas في ذلك الوقت"), "دورها كبطلة لـDivas في ذلك الوقت");
});
