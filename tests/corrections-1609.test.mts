import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1609: «Unbound co.» بحرف صغير جنب «Unbound Co.» في نفس الخبر.
test("NJPW unit Unbound Co. is always written with a capital C", () => {
  assert.equal(applyCorrections("فريق Unbound co. (شينغو تاكاغي)"), "فريق Unbound Co. (شينغو تاكاغي)");
  assert.equal(applyCorrections("فريق Unbound Co. (يوتا تسوجي)"), "فريق Unbound Co. (يوتا تسوجي)");
});
