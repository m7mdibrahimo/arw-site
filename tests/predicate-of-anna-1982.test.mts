import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1982: «لا يرى أن اتحاد TNA قادرا على الفوز بهذه الصفقة» went out in the D-Von Dudley story.
test("the word said about the noun after «أن» has no «ا» (#1982)", () => {
  for (const [bad, good] of [
    ["لا يرى أن اتحاد TNA قادرا على الفوز بهذه الصفقة.", "لا يرى أن اتحاد TNA قادر على الفوز بهذه الصفقة."],
    ["أكد أنه مستعدا للعودة.", "أكد أنه مستعد للعودة."],
    ["قال إن WWE غير مهتما بالصفقة.", "قال إن WWE غير مهتم بالصفقة."],
  ]) {
    assert.equal(applyCorrections(bad), good);
    assert.equal(applyCorrections(good), good);
  }
});

test("right sentences stay as they are (#1982)", () => {
  for (const ok of [
    "يتمنى أن أكون قادرا على العودة.",
    "أكد أنه لم يكن مستعدا للنزال.",
    "يأمل أن يعود ويل أوسبراي قادرا على المنافسة.",
    "قال إن اتحاد AEW ما زال قادرا على المنافسة.",
    "يريد أن يكون WWE قادرا على المنافسة.",
    "يرى أنه يستطيع أن يجعله سعيدا.",
  ]) assert.equal(applyCorrections(ok), ok);
});
