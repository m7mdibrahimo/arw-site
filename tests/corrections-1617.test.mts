import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1617: «متهم القيادة» من غير باء، و«لا هيدرا»، و«زاريا ليزي رين» لازقين.
test("متهم takes ب before the charge", () => {
  assert.equal(applyCorrections("أن عبد الفتاح متهم القيادة بسرعة"), "أن عبد الفتاح متهم بالقيادة بسرعة");
  assert.equal(applyCorrections("وهي متهمة الاحتيال"), "وهي متهمة بالاحتيال");
  assert.equal(applyCorrections("المتهم الأول في القضية"), "المتهم الأول في القضية");
});
test("La Hiedra and the Zaria & Lizzy Rain team", () => {
  assert.equal(applyCorrections("ليدي فلامر ولا هيدرا"), "ليدي فلامر ولاهيدرا");
  assert.equal(applyCorrections("ضد فريق زاريا ليزي رين"), "ضد فريق زاريا وليزي رين");
});
