// INCIDENTS #1935: a schedule story without its schedule, a run sheet told as done, and Q&A as «أسئلة وأبحاث».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, runSheetIsPlanned, scheduleListDropped } from "../scripts/news-qa.ts";

const SRC = "Warner Bros Discovery announced the AEW TV lineup for the month of January. January 1 AEW Dynamite January 2 AEW Collision January 6 AEW Dynamite January 9 AEW Collision January 13 AEW Dynamite January 16 AEW Collision";
const TITLE = "الإعلان عن جدول عروض AEW التلفزيونية لشهر يناير";

test("a schedule story lists its dates", () => {
  assert.deepEqual(scheduleListDropped(TITLE, "جدول شهر يناير القادم، وعرض AEW Dynamite يوم الجمعة 1 يناير.", SRC), { source: 6, body: 2 });
  assert.equal(scheduleListDropped(TITLE, ["1", "2", "6", "9", "13", "16"].map(d => `- ${d} يناير: عرض`).join("\n"), SRC), null);
  assert.equal(scheduleListDropped("توني خان يتحدث عن عروض يناير", "عرض يوم 1 يناير", SRC), null);
  assert.equal(scheduleListDropped(TITLE, "عرض يوم 1 يناير", "The AEW schedule changes on January 1."), null);
});

test("what a run sheet plans has not happened yet", () => {
  const src = "According to the run sheet for tonight’s show, Lola Vice will be announced as a participant, leading to a match between the two.";
  assert.equal(runSheetIsPlanned("حيث تم الإعلان عن أربع مصارعات خلال عرض WWE RAW. وأدى ذلك إلى نزال بينهن.", src),
    "حيث من المقرر الإعلان عن أربع مصارعات خلال عرض WWE RAW. وأدى ذلك إلى نزال بينهما.");
  const done = "تم الإعلان عن أربع مصارعات خلال عرض WWE RAW.";
  assert.equal(runSheetIsPlanned(done, "Four women were announced on RAW."), done);
});

test("Q&A", () => assert.equal(applyCorrections("جلسة أسئلة وأبحاث حديثة"), "جلسة أسئلة وأجوبة حديثة"));
