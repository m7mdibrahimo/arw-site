import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("a wrestler returns to the promotion, not to «عرض» plus its name (#1857)", () => {
  assert.equal(applyCorrections("تكشف سبب عودتها إلى عرض Stardom بعد رحيلها عن WWE"), "تكشف سبب عودتها إلى Stardom بعد رحيلها عن WWE");
  assert.equal(applyCorrections("دفعها للعودة المفاجئة إلى عرض Stardom في 24 ديسمبر"), "دفعها للعودة المفاجئة إلى Stardom في 24 ديسمبر");
  for (const ok of ["عادت إلى عرض WWE RAW", "عاد إلى عرض WWE في ماديسون سكوير جاردن", "عاد إلى عرض AEW Dynamite", "عاد إلى عرض WWE المرتقب في السعودية", "عادت إلى عرض Stardom Year End"]) {
    assert.equal(applyCorrections(ok), ok);
  }
});

test("forcing a catchphrase (#1857)", () => {
  assert.equal(applyCorrections("وإطلاق الأغاني ومحاولة فرض عبارات شهيرة قبل إتقان"), "وإطلاق الأغاني ومحاولة نشر عبارات خاصة بهم قبل إتقان");
});
