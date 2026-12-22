import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixMyReasonInQuote, namePWInsider, titleVagueTopic } from "../scripts/news-qa.ts";

test("«internal reaction» headlines that never say the reaction are vague (#1815)", () => {
  assert.ok(titleVagueTopic("كواليس تفاعل WWE الداخلي مع أداء فريق ذا 946 الحالي"));
  assert.ok(titleVagueTopic("كواليس رد فعل WWE الداخلي على إقامة عرض AEW Revolution 2027 في SoFi Stadium"));
  assert.equal(titleVagueTopic("مصدر في WWE: فريق ذا 946 أفضل قصة نجاح للشركة في عام 2026"), null);
  assert.equal(titleVagueTopic("تفاعل الجماهير مع عودة رويس كيز يفاجئ WWE"), null);
});

test("a quote that starts as «I» gives the speaker's own reason (#1815)", () => {
  const raw = "Blake Monroe: I Personally Think I Would Do Really Good In The Elimination Chamber, Given My History";
  assert.equal(fixMyReasonInQuote("بليك مونرو: أعتقد أنني سأقدم أداء رائعا في نزال Elimination Chamber نظرا لماضيها المتميز", raw), "بليك مونرو: أعتقد أنني سأقدم أداء رائعا في نزال Elimination Chamber نظرا لماضيي المتميز");
  const other = "بليك مونرو: أعتقد أنني سأفوز على ليف مورغان بسبب إصابتها";
  assert.equal(fixMyReasonInQuote(other, "Blake Monroe: I Will Beat Liv Morgan Because Of Her Injury"), other);
});

test("«According to PWInsider» keeps its name (#1815)", () => {
  const src = "According to PWInsider, several people within WWE are pushing for Hill.";
  assert.equal(namePWInsider("بعد. وبحسب تقارير صحفية، أراد الفريق", src), "بعد. وبحسب موقع PWInsider، أراد الفريق");
  assert.equal(namePWInsider("وفقا لتقارير صحفية، أراد الفريق", src), "بحسب موقع PWInsider، أراد الفريق");
  assert.equal(namePWInsider("كشفت تقارير صحفية أن الخطأ بشري", src), "كشف موقع PWInsider أن الخطأ بشري");
  const two = src + " Fightful Select adds more.";
  assert.equal(namePWInsider("وبحسب تقارير صحفية، أراد", two), "وبحسب تقارير صحفية، أراد");
});

test("the four wrong words are corrected (#1815)", () => {
  assert.equal(applyCorrections("رغم تساءلها عما إذا"), "رغم تساؤلها عما إذا");
  assert.equal(applyCorrections("دانهاوزن خلال فترة فاصلة في صالة"), "دانهاوزن خلال الفاصل الإعلاني في صالة");
  assert.equal(applyCorrections("بوصفه مصارعا مجدا"), "بوصفه مصارعا مجتهدا");
  assert.equal(applyCorrections("أن الخطأ ناتج عن خطأ بشري بحت"), "أن السبب خطأ بشري");
});
