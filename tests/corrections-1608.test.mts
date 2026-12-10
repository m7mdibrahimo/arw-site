import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1608: «في استبق»، «الإبكار بالإعلان»، و«اللقطة التي تعرض لها».
test("misspelt masdar, heavy wording and spot→حركة are corrected", () => {
  assert.equal(applyCorrections("كرغبة من WWE في استبق منافسه"), "كرغبة من WWE في استباق منافسه");
  assert.equal(applyCorrections("إحدى الأفكار هي الإبكار بالإعلان عن مكان العرض"), "إحدى الأفكار هي الإعلان المبكر عن مكان العرض");
  assert.equal(applyCorrections("تطرق إلى اللقطة التي تعرض لها الراحل"), "تطرق إلى الحركة التي تعرض لها الراحل");
  assert.equal(applyCorrections("يحاول استباق منافسه"), "يحاول استباق منافسه");
});
