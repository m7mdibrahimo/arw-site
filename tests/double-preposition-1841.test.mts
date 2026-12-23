import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("two glued prepositions, the object's tanween, the indie level and Sapolsky's gender (#1841)", () => {
  assert.equal(applyCorrections("توجيه انتقاداته لباتحاد NJPW"), "توجيه انتقاداته لاتحاد NJPW");
  assert.equal(applyCorrections("قد سجل ظهور مفاجئا في العرض"), "قد سجل ظهورا مفاجئا في العرض");
  assert.equal(applyCorrections("فهو في مستوى مستقل"), "فهو في مستوى المصارعة المستقلة");
  assert.equal(applyCorrections("يستعد جيب سابولسكي لتقديم ندوتها السنوية"), "يستعد جيب سابولسكي لتقديم ندوته السنوية");
});

test("right text stays as it is (#1841)", () => {
  for (const s of ["انتقد اتحاد NJPW", "أشاد باتحاد AEW", "سجل ظهورا مفاجئا", "سجل ظهور النجم رقما كبيرا", "قدمت بايلي ندوتها السنوية"]) assert.equal(applyCorrections(s), s);
});
