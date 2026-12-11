import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1621: «أعلن دانهاوزن دوره، لكنه تبين أن» و«طالت الشائعات طويلا».
test("broken turn sentence and redundant rumor phrase are fixed", () => {
  assert.equal(
    applyCorrections("بعد أن أنهت جوليا الفقرة، أعلن دانهاوزن دوره، لكنه تبين أن الحذاء لا يعود له"),
    "بعد أن أنهت جوليا الفقرة، جاء دور دانهاوزن، لكن تبين أن الحذاء لا يعود له",
  );
  assert.equal(applyCorrections("طالت الشائعات طويلا وجود جهاز"), "انتشرت الشائعات منذ فترة طويلة وجود جهاز");
  // «دوره الجديد» معنى صحيح ويفضل زي ما هو
  assert.equal(applyCorrections("أعلن المدرب دوره الجديد"), "أعلن المدرب دوره الجديد");
});
