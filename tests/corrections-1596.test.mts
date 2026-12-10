import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1596: «countered into the Raging Fire» came out as «عكس حركة بلايد راننر لصالح ريجينغ فاير».
test("a counter into a move is «إلى حركة», never «لصالح»", () => {
  assert.equal(applyCorrections("عبر عكس حركة بلايد راننر لصالح ريجينغ فاير."), "عبر عكس حركة بلايد راننر إلى حركة ريجينغ فاير.");
  assert.equal(applyCorrections("وعكس محاولة Blade Runner لصالح حركة Raging Fire"), "وعكس محاولة Blade Runner إلى حركة Raging Fire");
  assert.equal(applyCorrections("تنازل عن اللقب لصالح زميله"), "تنازل عن اللقب لصالح زميله");
});
