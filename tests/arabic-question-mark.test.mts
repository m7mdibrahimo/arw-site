import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1592: «هل سيشارك سنوب دوغ في عرض AEW Revolution?» — Latin «?» closing an Arabic question.
test("Arabic question ending in an English name gets «؟»", () => {
  assert.equal(applyCorrections("هل سيشارك سنوب دوغ في عرض AEW Revolution? أثار أسطورة الراب"), "هل سيشارك سنوب دوغ في عرض AEW Revolution؟ أثار أسطورة الراب");
  assert.equal(applyCorrections("وهل يعود John Cena? لم يتأكد"), "وهل يعود John Cena؟ لم يتأكد");
  // show names that carry their own «?» stay as they are
  const show = "وخلال استضافته في بودكاست What Do You Wanna Talk About? مع تشيلسي غرين";
  assert.equal(applyCorrections(show), show);
  const show2 = "تحدثت أليكسا بليس خلال استضافتها في حلقة من برنامج What's Your Story? مع ستيفاني مكمان.";
  assert.equal(applyCorrections(show2), show2);
});
