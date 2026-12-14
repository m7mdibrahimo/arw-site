import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

// INCIDENTS #1657: أخطاء أخبار مساء 14 ديسمبر 2026.
test("corrections of 14/12 evening", () => {
  assert.equal(applyCorrections("مؤكدة أنها لم تكن تتوقع ذلك الإطلاق."), "مؤكدة أنها لم تكن تتوقع ذلك على الإطلاق.");
  assert.equal(applyCorrections("حضرت عرضا في عرض WWE SmackDown برفقة والدها"), "حضرت عرض WWE SmackDown برفقة والدها");
});

test("a dual «تعاملا بمزاح» is blocked", () => {
  const body = "انتقد فينس روسو القبلة في عرض WrestlePalooza.\n\nأوضح روسو أن النجوم تعاملا بمزاح ومرح بدلا من إظهار خيبة الأمل، وهذه فقرة طويلة بما يكفي للفحص.";
  assert.ok(checkArticle("فينس روسو ينتقد قبلة سي ام بانك وسيث رولينز", body).some((i: any) => i.code === "dual_form"));
  const ok = body.replace("النجوم تعاملا بمزاح ومرح", "رد فعلهم كان المزاح");
  assert.ok(!checkArticle("فينس روسو ينتقد قبلة سي ام بانك وسيث رولينز", ok).some((i: any) => i.code === "dual_form"));
});
