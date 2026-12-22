import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, titleVagueTopic } from "../scripts/news-qa.ts";

test("a headline that promises plans and never says them is vague (#1812)", () => {
  for (const t of [
    "خطط WWE الحالية لعودة برون بريكر في ظل غيابه عن الشاشة",
    "الكشف عن خطط WWE طويلة الأجل لبطولة جون سينا الكلاسيكية",
    "الكشف عن خطط WWE التي لم تكتمل لبرونسون ريد وبرون بريكر",
    "تفاصيل خطط WWE لظهور ذا روك في عرض Survivor Series 2026",
    "توقعات حول خطط اتحاد AEW الأصلية لبطولة العالم قبل إصابة ويل أوسبراي",
  ]) assert.ok(titleVagueTopic(t), t);
  for (const t of [
    "تقارير: WWE يخطط لدفعة كبيرة لبرون بريكر عند عودته إلى الشاشة",
    "الكشف عن خطط AEW الملغاة لفوز ام جيه اف على سي ام بانك في نزالهم الثالث",
    "تفاصيل خطط WWE لنزال على اللقب العالمي يجمع رومان رينز ورويس كيز بعد عرض Survivor Series 2026",
    "الكشف عن خطط تصعيد كيلاني جوردان إلى القائمة الرئيسية في WWE",
    "خطط ذا روك الأصلية لعرض WWE Survivor Series انهارت في اللحظة الأخيرة",
  ]) assert.equal(titleVagueTopic(t), null, t);
});

test("«يكتسببن» loses its doubled letter, real doubled verbs stay (#1812)", () => {
  assert.equal(applyCorrections("النجمات يكتسببن زخما أكبر"), "النجمات يكتسبن زخما أكبر");
  for (const t of ["المصارعات يستمررن في المنافسة", "النجمات يستعددن للعرض", "المصارعات يحببن الحلبة"]) assert.equal(applyCorrections(t), t);
});
