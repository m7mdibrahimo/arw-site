import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1650: Kylie Rae اتكتبت «بايلي راي».
test("Kylie Rae is كايلي راي", () => {
  assert.equal(applyCorrections("نزالها الأخير ضد بايلي راي يوم 11 ديسمبر"), "نزالها الأخير ضد كايلي راي يوم 11 ديسمبر");
  assert.equal(applyCorrections("ألهمتها بايلي لتصبح مصارعة"), "ألهمتها بايلي لتصبح مصارعة");
});
