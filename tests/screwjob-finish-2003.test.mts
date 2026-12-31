// INCIDENTS #2003 — "a screwjob finish" went out as «نهايات مثيرة للجدل» of the whole show, under «تقرير كواليس سحب نزال…» (Bayley).
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { backstageReportTitle, oneScrewjobFinish } from "../scripts/news-qa";
import { lessonsForSource } from "../scripts/editorial";

const source = 'The original plan for the December 26 match at MSG was for a "screwjob finish," which would then lead toward a six-woman tag team match.';

test("one match has one finish", () => {
  assert.equal(oneScrewjobFinish("تضمنت الخطة نهايات مثيرة للجدل تسبق النزال", source), "تضمنت الخطة نهاية مثيرة للجدل تسبق النزال");
  assert.equal(oneScrewjobFinish("شهد العرض نهايات مثيرة للجدل", "The show had several screwjob finishes"), "شهد العرض نهايات مثيرة للجدل");
  assert.equal(oneScrewjobFinish("شهد العرض نهايات مثيرة للجدل", "The show was good"), "شهد العرض نهايات مثيرة للجدل");
});

test("the phrase is taught to the model when a source has it", () => {
  assert.match(lessonsForSource(source), /بنهاية مثيرة للجدل/);
});

test("a backstage report's title says what happened", () => {
  assert.equal(backstageReportTitle("تقرير كواليس سحب نزال بايلي على اللقب من عرض WWE Live Event"), "كواليس إلغاء نزال بايلي على اللقب من عرض WWE Live Event");
  for (const fine of ["تقرير كواليس حول مستقبل فريق ذا فيجن في اتحاد WWE", "تقرير من الكواليس: مصارعون يترددون في خوض نزالات السلالم"]) assert.equal(backstageReportTitle(fine), fine);
});

test("the news bot runs both", () => {
  const bot = fs.readFileSync("scripts/fightful-watcher.ts", "utf-8");
  assert.ok(bot.includes("rewritten.title = backstageReportTitle(") && bot.includes("oneScrewjobFinish("));
});
