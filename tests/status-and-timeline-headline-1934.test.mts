// INCIDENTS #1934: «الموعد المتوقع لعودة …» and «موقف … من المشاركة» hide the date and the answer; "doesn't look likely" is not «غير مؤكد».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, reportNamed, titleVagueTopic, unlikelyNotUnsure } from "../scripts/news-qa.ts";

test("a headline that keeps the date or the answer for the text is refused", () => {
  for (const bad of [
    "الموعد المتوقع لعودة راندي أورتن إلى عروض WWE في ظل غيابه الحالي",
    "الموعد المتوقع لعودة أوبا فيمي إلى WWE وخطط مواجهة رومان رينز في WrestleMania 43",
    "ديف ميلتزر وبرايان ألفاريز يناقشون موقف سويرف ستريكلاند من المشاركة في عرض AEW Revolution",
    "الكشف عن موقف ذا روك من المشاركة في عرض WrestleMania 43 وسط شكوك الكواليس",
    "موقف آدم كوبلاند من المشاركة في عرض AEW Revolution 2027 رغم غياب ظهوره التلفزيوني",
  ]) assert.ok(titleVagueTopic(bad), bad);
  for (const ok of [
    "تقارير: عودة راندي أورتن إلى WWE متوقعة مع عرض Royal Rumble 2027",
    "ديف ميلتزر: مشاركة سويرف ستريكلاند في عرض AEW Revolution غير مرجحة بسبب إصابة الكاحل",
    "تقارير: WWE لا يخطط لمشاركة ذا روك في نزالات عرض WrestleMania 43",
    "ليلى جراي تكشف عن خضوعها لجراحة ثانية في الركبة وتحدد الموعد المتوقع لعودتها إلى AEW",
    "موقف سويرف ستريكلاند من المشاركة في عرض AEW Revolution يظل غير محسوم",
    "اتحاد WWE يعلن موعد عودة أوبا فيمي وسط غيابه عن الشاشة",
  ]) assert.equal(titleVagueTopic(ok), null, ok);
});

test("unlikely is not unsure", () => {
  assert.equal(unlikelyNotUnsure("الأمر غير مؤكد", "Swerve doesn’t look likely for that show"), "الأمر غير مرجح");
  assert.equal(unlikelyNotUnsure("الأمر غير مؤكد", "his status is unclear and he is unlikely"), "الأمر غير مؤكد");
  assert.equal(unlikelyNotUnsure("الأمر غير مؤكد", "He may return"), "الأمر غير مؤكد");
});

test("WrestleVotes is named when it is the reporter", () => {
  assert.equal(reportNamed("كشفت تقارير صحفية أن أورتن", "WrestleVotes was asked about Orton's status"), "كشف تقرير من WrestleVotes أن أورتن");
  assert.equal(reportNamed("كشفت تقارير صحفية أن أورتن", "WrestleVotes reported it and Dave Meltzer agreed"), "كشفت تقارير صحفية أن أورتن");
});

test("phrases", () => {
  assert.equal(applyCorrections("ليس هناك أي خططات لمشاركته"), "ليس هناك أي خطط لمشاركته");
  assert.equal(applyCorrections("مخططات العرض"), "مخططات العرض");
  assert.equal(applyCorrections("فترة غيابه قد اقتربت من نهايتها قريبا."), "فترة غيابه قد اقتربت من نهايتها.");
});
