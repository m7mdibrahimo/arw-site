// INCIDENTS #1979 — the name fixer turned «خسارته بطولة يونيفرسال» into «خسارته بطل يونيفرسال».
import test from "node:test";
import assert from "node:assert/strict";
import { fixNearGlossaryNames, applyCorrections } from "../scripts/news-qa";

test("a belt never takes the spelling of its champion", () => {
  const t = "بعد خسارته بطولة يونيفرسال أمام جولدبرج.";
  assert.equal(fixNearGlossaryNames(t, ["بطل يونيفرسال"]), t);
  assert.equal(fixNearGlossaryNames("فاز كارلي برايفر", ["كارلي برافو"]), "فاز كارلي برافو");
});
test("the three wordings are corrected before publishing", () => {
  assert.equal(applyCorrections("بعد خسارته بطل يونيفرسال في العرض."), "بعد خسارته بطولة يونيفرسال في العرض.");
  assert.equal(applyCorrections("خسر بطل WWE كودي رودز النزال."), "خسر بطل WWE كودي رودز النزال.");
  assert.equal(applyCorrections("أبدى قلقه الشيق والمبالغ فيه على سلامته."), "أبدى قلقه على سلامته.");
  assert.equal(applyCorrections("ريك فلير وروددي بايبر"), "ريك فلير ورودي بايبر");
});
