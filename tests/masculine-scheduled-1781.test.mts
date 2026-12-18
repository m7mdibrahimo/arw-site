import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1781
test("«العرض المقرر» takes a masculine pronoun, even after the «إقامتهم» correction", () => {
  assert.equal(applyCorrections("حاضرا في العرض المقرر إقامتها يوم 18 ديسمبر."), "حاضرا في العرض المقرر إقامته يوم 18 ديسمبر.");
  assert.equal(applyCorrections("حاضرا في العرض المقرر إقامتهم يوم 18 ديسمبر."), "حاضرا في العرض المقرر إقامته يوم 18 ديسمبر.");
  assert.equal(applyCorrections("مواعيد العروض المقرر إقامتهم يوم 18 ديسمبر."), "مواعيد العروض المقرر إقامتها يوم 18 ديسمبر.");
  assert.equal(applyCorrections("في البطولة المقرر إقامتها يوم 18 ديسمبر."), "في البطولة المقرر إقامتها يوم 18 ديسمبر.");
});

test("«first-ever winner» is not a title called «الفائز الأول»", () => {
  assert.equal(applyCorrections("توج جون سينا فاتو بلقب الفائز الأول ببطولة جون سينا الكلاسيكية."), "توج جون سينا فاتو كأول فائز ببطولة جون سينا الكلاسيكية.");
});
