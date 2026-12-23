import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixInventedMoreThan } from "../scripts/news-qa.ts";

test("«for seven decades» is not «more than seven» (#1825)", () => {
  const ar = "امتدت مسيرة إيستوود لأكثر من سبعة عقود.";
  assert.equal(fixInventedMoreThan(ar, "Eastwood had been in the acting/directing space for seven decades."), "امتدت مسيرة إيستوود على مدار سبعة عقود.");
  assert.equal(fixInventedMoreThan(ar, "He acted for more than seven decades."), ar);
  assert.equal(fixInventedMoreThan(ar, "He acted for seven decades. Over seven decades, he won it all."), ar);
  assert.equal(fixInventedMoreThan(ar, "He had a long career."), ar);
});

test("a title match is «نزال على بطولة» (#1825)", () => {
  assert.equal(applyCorrections("فانيتي بروجيكت يحصل على مواجهة المنافسة على بطولة WWE NXT للفرق"), "فانيتي بروجيكت يحصل على نزال على بطولة WWE NXT للفرق");
  assert.equal(applyCorrections("الإعلان عن مواجهة إعادة على بطولة WWE NXT للفرق"), "الإعلان عن نزال إعادة على بطولة WWE NXT للفرق");
});
