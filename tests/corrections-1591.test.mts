import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1591: «استذكر فيها مناقب» و«معاقبته بدنيا وقسوة».
test("round 2026-12-09 evening corrections", () => {
  assert.equal(applyCorrections("وقدم سي ام بانك كلمة مؤثرة استذكر فيها مناقب ريد."), "وقدم سي ام بانك كلمة مؤثرة تحدث فيها عن ريد.");
  assert.equal(applyCorrections("وكنت أرغب في معاقبته بدنيا وقسوة."), "وكنت أرغب في معاقبته بقسوة.");
});
