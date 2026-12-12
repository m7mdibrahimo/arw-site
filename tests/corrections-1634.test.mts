import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1634: heavy words in the Chad Gable story.
test("simple words for control and attack", () => {
  assert.equal(applyCorrections("قبل أن يستعيد بايج السطوة عبر"), "قبل أن يستعيد بايج السيطرة عبر");
  assert.equal(applyCorrections("ورغم التعذيب المستمر، رد غيبل"), "ورغم الهجوم المستمر، رد غيبل");
});
