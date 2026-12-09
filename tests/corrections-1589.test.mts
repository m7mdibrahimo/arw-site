import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1589: «a UBS conference» (مؤتمر مستثمرين) اتكتب «مؤتمر UBS الصحفي».
test("«مؤتمر UBS الصحفي» becomes «مؤتمر UBS»", () => {
  assert.equal(applyCorrections("خلال مشاركته في مؤتمر UBS الصحفي، قال"), "خلال مشاركته في مؤتمر UBS، قال");
  assert.equal(applyCorrections("في مؤتمر Morgan Stanley Technology الصحفي"), "في مؤتمر Morgan Stanley Technology");
  // مؤتمر صحفي عادي يفضل زي ما هو
  assert.equal(applyCorrections("في المؤتمر الصحفي بعد العرض"), "في المؤتمر الصحفي بعد العرض");
});
