import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1601: «هزمت X كل من»، «سيخل»، «أحدثه»، «جماهير … سيقومون».
test("round 2026-12-10 afternoon corrections", () => {
  assert.equal(applyCorrections("هزمت بطلة AEW TBS كوين أميناتا وثاندر روزا كل من فيرتفيكسن وكانديلا."), "هزمت بطلة AEW TBS كوين أميناتا وثاندر روزا كلا من فيرتفيكسن وكانديلا.");
  assert.equal(applyCorrections("هزم أوكادا خصمه بمساعدة كل من واردلو وديفيس."), "هزم أوكادا خصمه بمساعدة كل من واردلو وديفيس.");
  assert.equal(applyCorrections("الفائزون: فريق موتور سيخل ماشين جانز"), "الفائزون: فريق موتور سيتي ماشين جانز");
  assert.equal(applyCorrections("للترويج لأكبر أحدثه."), "للترويج لأكبر أحداثه.");
  assert.equal(applyCorrections("أن جماهير WWE من حول العالم سيقومون بالرحلة."), "أن جماهير WWE من حول العالم ستقوم بالرحلة.");
});
