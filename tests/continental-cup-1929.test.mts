import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1929: AEW's Continental Challenge Cup is «القاري», never WWE's «القارات».
test("Continental Challenge Cup and the podcast co-host", () => {
  assert.equal(applyCorrections("كما فاز بكأس تحدي القارات بعد"), "كما فاز بكأس التحدي القاري بعد");
  assert.equal(applyCorrections("فاز ببطولة القارات"), "فاز ببطولة القارات");
  assert.equal(applyCorrections("بودكاست Marking Out with MVP ودواين سويزي"), "بودكاست Marking Out with MVP مع دواين سويزي");
  assert.equal(applyCorrections("بودكاست Marking Out with MVP وقال"), "بودكاست Marking Out with MVP وقال");
});
