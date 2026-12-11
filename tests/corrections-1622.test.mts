import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1622: Angelo Dawkins اتكتب «دوكينز» جنب «داوكينز» في نفس الخبر.
test("Dawkins is spelled as the glossary", () => {
  assert.equal(applyCorrections("لفورد ودوكينز منذ"), "لفورد وداوكينز منذ");
  assert.equal(applyCorrections("أنجيلو دوكينز"), "أنجيلو داوكينز");
  assert.equal(applyCorrections("أنجيلو داوكينز"), "أنجيلو داوكينز");
});
