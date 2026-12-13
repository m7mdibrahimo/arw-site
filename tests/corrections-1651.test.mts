import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1651: «أيه جيه لي»، «استياله»، «كاي فايبي»، «رحيل المصارع الراحل».
test("round 2026-12-13 evening fixes", () => {
  assert.equal(applyCorrections("شاركت أيه جيه لي اللقطة"), "شاركت إيه جيه لي اللقطة");
  assert.equal(applyCorrections("عبر عن استياله"), "عبر عن استيائه");
  assert.equal(applyCorrections("مفهوم كاي فايبي"), "مفهوم الكايفيب");
  assert.equal(applyCorrections("بعد رحيل المصارع الراحل باك"), "بعد رحيل المصارع باك");
});
