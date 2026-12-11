import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1624: «يركز بالكامل حاليا على فوز ببطولة NXT» ناقصة «ال».
test("focus on winning keeps the definite article", () => {
  assert.equal(applyCorrections("يركز بالكامل حاليا على فوز ببطولة NXT"), "يركز بالكامل حاليا على الفوز ببطولة NXT");
  assert.equal(applyCorrections("مصمم على فوز باللقب"), "مصمم على الفوز باللقب");
  assert.equal(applyCorrections("حصل على فوز بفارق كبير"), "حصل على فوز بفارق كبير");
});
