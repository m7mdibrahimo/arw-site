import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1660: أخبار بطولة جون سينا الكلاسيكية 2026-12-15.
test("a pre-show comes before the main show", () => {
  assert.equal(applyCorrections("على منصة Netflix، يليه عرض تمهيدي في السابعة مساء"), "على منصة Netflix، يسبقه عرض تمهيدي في السابعة مساء");
  assert.equal(applyCorrections("الثامنة مساء، ويليه عرض تمهيدي"), "الثامنة مساء، ويسبقه عرض تمهيدي");
});

test("«النزال الختامي ... تجمع» becomes «يجمع»", () => {
  assert.equal(
    applyCorrections("تقارير: النزال الختامي لعرض WWE جون سينا الكلاسيكية تجمع كيندال غراي"),
    "تقارير: النزال الختامي لعرض WWE جون سينا الكلاسيكية يجمع كيندال غراي",
  );
  assert.equal(applyCorrections("المباراة الختامية تجمع كيندال"), "المباراة الختامية تجمع كيندال");
});
