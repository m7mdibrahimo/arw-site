import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1613: خبر عقود WWE ووفاة برونسون ريد «درعا قانونية» و«عقود الحجز»، وخبر براد بايلور «تنعكس دلائله».
test("«درع» is masculine and «booking contracts» are wrestlers' contracts", () => {
  assert.equal(applyCorrections("كيف توفر عقود WWE درعا قانونية للشركة"), "كيف توفر عقود WWE درعا قانونيا للشركة");
  assert.equal(applyCorrections("تمثل درع قانونية"), "تمثل درع قانوني");
  assert.equal(applyCorrections("تفاصيل عقود الحجز في WWE"), "تفاصيل عقود المصارعين في WWE");
  assert.equal(applyCorrections("وهو ما تنعكس دلائله في القصص"), "وهو ما يظهر في القصص");
});
