import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixGuessedNiece, fixWeekendAsWeekly } from "../scripts/news-qa.ts";

test("INCIDENTS #1721: a «weekend event» is not a weekly one", () => {
  const ar = "تحول عرض Revolution إلى حدث أسبوعي ضخم، حيث تستعد الاتحادات";
  assert.equal(fixWeekendAsWeekly(ar, "Revolution has already turned into a big weekend event with promotions"), "تحول عرض Revolution إلى حدث ضخم على مدار عطلة نهاية الأسبوع، حيث تستعد الاتحادات");
  assert.equal(fixWeekendAsWeekly(ar, "a weekly event, also on the weekend events list"), ar);
  assert.equal(fixWeekendAsWeekly(ar, "a big event"), ar);
});

test("INCIDENTS #1721: «niece» never guesses the brother or the sister", () => {
  const ar = "تدربت إلى جانب ابنة أخيها في المركز";
  assert.equal(fixGuessedNiece(ar, "because my niece was gonna train"), "تدربت إلى جانب إحدى قريباتها في المركز");
  assert.equal(fixGuessedNiece(ar, "her niece, the daughter of her brother"), ar);
});

test("INCIDENTS #1721: «قرر ملء الفراغ» takes the noun", () => {
  assert.equal(applyCorrections("وهو الفراغ الذي قرر اتحاد AEW ملأه بعرض AEW Revolution"), "وهو الفراغ الذي قرر اتحاد AEW ملءه بعرض AEW Revolution");
  assert.equal(applyCorrections("الفراغ الذي ملأه بعرض جديد"), "الفراغ الذي ملأه بعرض جديد");
});
