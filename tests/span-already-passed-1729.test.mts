import test from "node:test";
import assert from "node:assert/strict";
import { fixSpanAlreadyPassed } from "../scripts/news-qa.ts";

const title = "الكشف عن سبب غياب دانتي مارتن عن عروض AEW لأكثر من ثمانية أسابيع";
const source = "Dante is already more than two months removed from his last match.";

test("INCIDENTS #1729: a span that already passed is not «about to pass»", () => {
  assert.equal(
    fixSpanAlreadyPassed("لكن اقتراب انقضاء ثمانية أسابيع على غيابه يمنح الجماهير أملا.", title, source),
    "لكن مرور أكثر من ثمانية أسابيع على غيابه يمنح الجماهير أملا.",
  );
});

test("INCIDENTS #1729: a span really about to pass stays", () => {
  const near = "مع اقتراب مرور ثمانية أسابيع على غيابه.";
  assert.equal(fixSpanAlreadyPassed(near, title, "He has been out for nearly two months."), near);
  assert.equal(fixSpanAlreadyPassed(near, "غياب دانتي مارتن", source), near);
});
