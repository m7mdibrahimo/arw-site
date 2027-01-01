import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixNearGlossaryNames } from "../scripts/news-qa.ts";
import { reviewPrompt } from "../scripts/second-look.ts";

test("a four-letter name with its g written the other way takes the glossary spelling (INCIDENTS #2031)", () => {
  assert.equal(fixNearGlossaryNames("يضم الفريق داجا وبيرتو، ويحمل وداجا اللقب.", ["داغا"]), "يضم الفريق داغا وبيرتو، ويحمل وداغا اللقب.");
});

test("other words, and a name already written right, stay as they are", () => {
  assert.equal(fixNearGlossaryNames("فاز داما على داجاتا.", ["داغا"]), "فاز داما على داجاتا.");
  assert.equal(fixNearGlossaryNames("فاز داغا.", ["داغا"]), "فاز داغا.");
});

test("Kiana James and the AED have one spelling", () => {
  assert.equal(applyCorrections("خسرت أمام كيانا جيمز"), "خسرت أمام كيانا جيمس");
  assert.equal(applyCorrections("واستخدام أجهزة مزيل الرجفان"), "واستخدام أجهزة إزالة الرجفان");
});

test("the second look asks who did each thing", () => {
  assert.match(reviewPrompt("ع", "ن", { title: "t", text: "x" }, ""), /مين عمله في المصدر/);
});
