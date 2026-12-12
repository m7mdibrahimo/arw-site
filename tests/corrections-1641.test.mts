import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1641: an elimination match is «نزال إقصائي», not «للقضاء».
test("elimination match is «إقصائي», not «للقضاء»", () => {
  assert.equal(applyCorrections("في نزال طاولات خماسي للقضاء ضد زاريا"), "في نزال طاولات خماسي إقصائي ضد زاريا");
  assert.equal(applyCorrections("في نزال للقضاء بين الفرق"), "في نزال إقصائي بين الفرق");
  assert.equal(applyCorrections("نزال رباعي للقضاء"), "نزال رباعي إقصائي");
  // courts stay as they are
  assert.equal(applyCorrections("قرر اللجوء للقضاء ضد الشركة"), "قرر اللجوء للقضاء ضد الشركة");
});
