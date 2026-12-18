import { test } from "node:test";
import assert from "node:assert/strict";
import { dropPromotionAfterName, applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1776
test("«WWE's John Cena» opens with the name only", () => {
  const t = "جون سينا نجم WWE يؤكد أن ألقاب البطولة لن يتم الدفاع عنها";
  assert.equal(dropPromotionAfterName(t, "WWE's John Cena Confirms John Cena Classic Titles Will Not Be Defended"), "جون سينا يؤكد أن ألقاب البطولة لن يتم الدفاع عنها");
  assert.equal(dropPromotionAfterName(t, "John Cena Confirms Titles Will Not Be Defended"), t);
});

test("next year's show is not a «general» show", () => {
  assert.equal(applyCorrections("إذا شارك في العرض العام القادم."), "إذا شارك في عرض العام القادم.");
});
