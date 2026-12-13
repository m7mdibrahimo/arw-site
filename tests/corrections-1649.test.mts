import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1649: «يتسعد»، «بيدج سي ام بانك»، «بطباعة قبلة».
test("round 2026-12-13 corrections", () => {
  assert.equal(applyCorrections("يتسعد اتحاد WWE لانطلاق البطولة"), "يستعد اتحاد WWE لانطلاق البطولة");
  assert.equal(applyCorrections("عندما أمسك سيث رولينز بيدج سي ام بانك لمنعه"), "عندما أمسك سيث رولينز بيد سي ام بانك لمنعه");
  assert.equal(applyCorrections("ليفاجئ بانك الجميع بطباعة قبلة على شفاه رولينز"), "ليفاجئ بانك الجميع بطبع قبلة على شفاه رولينز");
  assert.equal(applyCorrections("رفض اقتراحا لإعادة اللقطة مع هانغمان آدم بيدج"), "رفض اقتراحا لإعادة اللقطة مع هانغمان آدم بيدج");
});
