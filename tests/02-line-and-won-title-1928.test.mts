// INCIDENTS #1928: «أوتو لاين» for the team 02 Line, and «حقق بطولة RevPro» for winning a title.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("the team name and the won title are put right", () => {
  const cases: [string, string][] = [
    ["وذا يانغ باكس، وأوتو لاين في المركز العاشر", "وذا يانغ باكس، و02 Line في المركز العاشر"],
    ["توج الفريق باللقب وحقق بطولة RevPro البريطانية للفرق", "توج الفريق باللقب وفاز ببطولة RevPro البريطانية للفرق"],
    ["حققت بطولة الولاية في المصارعة قبل الانتقال", "فازت ببطولة الولاية في المصارعة قبل الانتقال"],
    ["لم يحقق بطولة WWE حتى الآن", "لم يفز ببطولة WWE حتى الآن"],
    ["فاز على غيلبيرج ليحقق بطولة WWE Light Heavyweight", "فاز على غيلبيرج ليفوز ببطولة WWE Light Heavyweight"],
  ];
  for (const [wrong, right] of cases) { assert.equal(applyCorrections(wrong), right); assert.equal(applyCorrections(right), right); }
});

test("a title that itself did well stays as it is", () => {
  const s = "حققت بطولة AEW العالمية نجاحا كبيرا";
  assert.equal(applyCorrections(s), s);
});
