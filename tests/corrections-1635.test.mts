import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1635: move names translated literally / misspelled in the Gunther–Bálor story.
test("move names are transliterated, never translated", () => {
  assert.equal(applyCorrections("ونفذ ركلة سقطة طائرة وباوربوند"), "ونفذ ركلة شوتغن دروب كيك وباوربومب");
  assert.equal(applyCorrections("قبل أن ينفذ ضربة الطائر الطاعن."), "قبل أن ينفذ حركة سلينغ بليد.");
});
