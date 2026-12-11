import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1616: «موهبة WWE NXT السابق» — «موهبة» مؤنثة والصفة جت مذكر.
test("«موهبة WWE NXT السابق» becomes «مصارع WWE NXT السابق»", () => {
  assert.equal(applyCorrections("اعتقال موهبة WWE NXT السابق محمد عبد الفتاح"), "اعتقال مصارع WWE NXT السابق محمد عبد الفتاح");
  assert.equal(applyCorrections("يواجه موهبة عرض WWE NXT السابق محمد"), "يواجه مصارع عرض WWE NXT السابق محمد");
  // المؤنث الصحيح يفضل زي ما هو
  assert.equal(applyCorrections("الموهبة السابقة في WWE NXT"), "الموهبة السابقة في WWE NXT");
  assert.equal(applyCorrections("موهبة WWE NXT السابقة"), "موهبة WWE NXT السابقة");
});
