import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixJustOverAWeek } from "../scripts/news-qa.ts";

test("INCIDENTS #1719: «just over a week» is not «one week only»", () => {
  const ar = "ولكن قبل أسبوع واحد فقط من موعد العرض، تغير خصمه.";
  assert.equal(fixJustOverAWeek(ar, "but just over a week before the show"), "ولكن قبل أكثر من أسبوع بقليل من موعد العرض، تغير خصمه.");
  assert.equal(fixJustOverAWeek(ar, "just one week before the show"), ar);
  assert.equal(fixJustOverAWeek("قبل أسبوعين من العرض", "just over a week"), "قبل أسبوعين من العرض");
});

test("INCIDENTS #1719: one channel is «قناة», and shows are not people", () => {
  assert.equal(applyCorrections("على قنوات TBS ومنصة Max"), "على قناة TBS ومنصة HBO Max");
  assert.equal(applyCorrections("عبر قنوات TNT وTBS"), "عبر قنوات TNT وTBS");
  assert.equal(applyCorrections("العروض المقرر إقامتهم في أمريكا"), "العروض المقرر إقامتها في أمريكا");
});
