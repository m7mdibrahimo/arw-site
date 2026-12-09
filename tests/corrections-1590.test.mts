import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1590: «لم يننو» و«أديت وقتي».
test("round 2026-12-09 corrections", () => {
  assert.equal(applyCorrections("أنه لم يننو قط تكوين فريق"), "أنه لم ينو قط تكوين فريق");
  assert.equal(applyCorrections("قدمت كل ما لدي، وقد أديت وقتي."), "قدمت كل ما لدي، وقد أديت ما علي.");
});
