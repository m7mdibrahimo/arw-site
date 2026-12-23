import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«putting it mildly» is «أقل ما يقال»، and a doubled venue word is written once (#1831)", () => {
  assert.equal(applyCorrections("توني خان: وصف ملعب SoFi بأنه من أعظم الملاعب في عالم الرياضة هو تقليل من شأنه"), "توني خان: أقل ما يقال عن ملعب SoFi إنه من أعظم الملاعب في عالم الرياضة");
  assert.equal(applyCorrections("في شهر أبريل بملعب ملعب SoFi في لوس أنجلوس"), "في شهر أبريل بملعب SoFi في لوس أنجلوس");
  for (const ok of ["يقام في ملعب SoFi", "اعتبر كلامه تقليلا من شأنه", "وصف خصمه بأنه بطل كبير"]) assert.equal(applyCorrections(ok), ok);
});
