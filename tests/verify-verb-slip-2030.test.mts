import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«لتبين لها صحتها» gets its missing letter (INCIDENTS #2030)", () => {
  assert.equal(applyCorrections("قررت التحقق منها لتبين لها صحتها."), "قررت التحقق منها لتتبين لها صحتها.");
});

test("«to show her that» stays as it is", () => {
  const t = "تحدثت معها لتبين لها أن القرار نهائي.";
  assert.equal(applyCorrections(t), t);
});
