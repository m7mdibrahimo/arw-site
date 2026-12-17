import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("two companies with one singular verb, and «يضمن اتحاد … حصوله» without its lam (#1757)", () => {
  for (const [bad, good] of [
    ["اتحاد AEW ومنصة TrillerTV يتفق على حكم قضائي بقيمة 5.2 مليون دولار", "اتحاد AEW يتفق مع منصة TrillerTV على حكم قضائي بقيمة 5.2 مليون دولار"],
    ["وقال إن اتحاد AEW ومنصة TrillerTV اتفقا على التسوية", "وقال إن اتحاد AEW اتفق مع منصة TrillerTV على التسوية"],
    ["الاتفاق الجديد الذي يضمن اتحاد AEW حصوله على المبلغ", "الاتفاق الجديد الذي يضمن لاتحاد AEW حصوله على المبلغ"],
  ]) {
    assert.equal(applyCorrections(bad), good);
    assert.equal(applyCorrections(good), good);
  }
  for (const fine of ["اتحاد AEW يتفق مع منصة TrillerTV على حكم", "يضمن له حصوله على المبلغ"]) assert.equal(applyCorrections(fine), fine);
});
