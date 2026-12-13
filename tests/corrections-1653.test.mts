import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1653: «فخره الشديد كروم بحسب وصفه» بدل «كأب».
test("proud as a father → كأب", () => {
  assert.equal(applyCorrections("وأعرب عن فخره الشديد كروم بحسب وصفه برؤيتها"), "وأعرب عن فخره الشديد كأب برؤيتها");
  assert.equal(applyCorrections("قال إنه فخور كروم بابنته"), "قال إنه فخور كأب بابنته");
  assert.equal(applyCorrections("استخدم متصفح كروم في البث"), "استخدم متصفح كروم في البث");
});
