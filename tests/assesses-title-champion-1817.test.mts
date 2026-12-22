import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, championCalledRival, titleVagueTopic } from "../scripts/news-qa.ts";

test("«X assesses …» headlines that never give the verdict are vague (#1817)", () => {
  assert.ok(titleVagueTopic("ديف ميلتزر يقيم مبيعات تذاكر اليوم الأول لعرض AEW Revolution 2027"));
  assert.ok(titleVagueTopic("ذا ميز يقيم فرصه في مواجهة رومان رينز"));
  assert.ok(titleVagueTopic("جايسي جاين تقيم انتقال فريق فايتال إنفلوينس إلى القائمة الرئيسية في WWE"));
  assert.equal(titleVagueTopic("ديف ميلتزر: مبيعات اليوم الأول لتذاكر AEW Revolution 2027 مخيبة للتوقعات"), null);
  assert.equal(titleVagueTopic("اتحاد WWE يقيم عرض SummerSlam في مينيابوليس"), null);
  assert.equal(titleVagueTopic("اتحاد AEW يقيم عروضا في المكسيك"), null);
  assert.equal(titleVagueTopic("اتحاد TNA يقيم نزالين على اللقب في عرض واحد"), null);
});

test("the man marked (c) in the source is the champion, not the rival (#1817)", () => {
  const src = "IWGP Heavyweight Championship: Yota Tsuji (c) vs. Kenny Omega";
  const names = { "Yota Tsuji": "يوتا تسوجي", "Kenny Omega": "كيني أوميغا" };
  assert.equal(championCalledRival("يجمع بين كيني أوميغا والمنافس يوتا تسوجي على بطولة IWGP", src, names), "يجمع بين كيني أوميغا والبطل يوتا تسوجي على بطولة IWGP");
  const right = "بين البطل يوتا تسوجي والمنافس كيني أوميغا";
  assert.equal(championCalledRival(right, src, names), right);
});

test("the wrong phrases are corrected (#1817)", () => {
  assert.equal(applyCorrections("لتريك باعتباره بطلا متكررا لبطولة الولايات المتحدة"), "لتريك إذ فاز أكثر من مرة ببطولة الولايات المتحدة");
  assert.equal(applyCorrections("وأكدت جاين أنها لا أتوافق مع هذه المطالب"), "وأكدت جاين أنها لا تتفق مع هذه المطالب");
});
