import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1631: Alex Herzog اتكتبت «هيرزوغ/هرزوج/هرتزوغ» في نفس الخبر وفي أخبار مختلفة.
test("Herzog is spelled as the glossary", () => {
  assert.equal(applyCorrections("أليكس هيرزوغ"), "أليكس هيرتسوغ");
  assert.equal(applyCorrections("اسم هرزوج ضمن"), "اسم هيرتسوغ ضمن");
  assert.equal(applyCorrections("وهرتزوغ"), "وهيرتسوغ");
  assert.equal(applyCorrections("جايسون هيرتسوغ"), "جايسون هيرتسوغ");
});
test("no tanween on وقت in idafa", () => {
  assert.equal(applyCorrections("منحها وقتا ظهور منتظم"), "منحها وقت ظهور منتظم");
});
