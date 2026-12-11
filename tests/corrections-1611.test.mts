import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1611: «بريرتو» بدل «بيرتو» (Berto من لوس بيروس ديل مال).
test("Berto is always written بيرتو", () => {
  assert.equal(applyCorrections("داغا وأنجيل وبريرتو وكيرا بورازو"), "داغا وأنجيل وبيرتو وكيرا بورازو");
  assert.equal(applyCorrections("بريرتو"), "بيرتو");
});
