// INCIDENTS #1939: a headline that hides the date it "reveals", «ثماني وأربعين ساعة أو ثلاثة», a plank called a stick, Fightful Select unnamed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, fixTimeDuals, nameCreditedOutlet, plankNotStick, titleVagueTopic } from "../scripts/news-qa.ts";

test("«الكشف عن موعد …» has to say the date", () => {
  for (const bad of [
    "الكشف عن موعد ظهور شايلو هيل الأول داخل الحلبة في عرض WWE SmackDown",
    "الكشف عن موعد ومكان عرض WWE Saturday Night's Main Event في شهر مارس 2027",
    "الكشف عن موعد ومكان إقامة عرض AEW Revolution 2027",
  ]) assert.ok(titleVagueTopic(bad), bad);
  for (const ok of [
    "شايلو هيل يخوض نزاله الأول في عرض WWE SmackDown ضد كيت ويلسون يوم 1 يناير 2027",
    "الكشف عن موعد عرض AEW Revolution: يوم 10 أبريل في لوس أنجلوس",
    "الكشف عن موعد عودة أوبا فيمي يوم 11 يناير",
  ]) assert.equal(titleVagueTopic(ok), null, ok);
});

test("a rough count of days stays rough", () => {
  assert.equal(fixTimeDuals("سيبقى في المستشفى ليومين أو ثلاثة حتى يستقر"), "سيبقى في المستشفى لأيام قليلة حتى يستقر");
  assert.equal(fixTimeDuals("قبل نحو يومين أو ثلاثة أيام من إعلان"), "قبل أيام قليلة من إعلان");
  assert.equal(fixTimeDuals("سيبقى ليلة أو ليلتين"), "سيبقى ليلة أو أكثر");
  assert.equal(fixTimeDuals("ليوم أو يومين"), "ليوم أو أكثر");
  assert.equal(fixTimeDuals("استمر يومين كاملين"), "استمر ثماني وأربعين ساعة كاملة");
});

test("a 2x4 is a plank", () => {
  assert.equal(plankNotStick("هاجمه بعصا خشبية", "attacking Rhodes using a 2×4"), "هاجمه بلوح خشبي");
  assert.equal(plankNotStick("هاجمه بعصا خشبية", "hit him with a kendo stick and a 2x4"), "هاجمه بعصا خشبية");
  assert.equal(plankNotStick("هاجمه بعصا خشبية", "hit him with a stick"), "هاجمه بعصا خشبية");
});

test("courtesy of Fightful Select names it, and the phrases", () => {
  assert.equal(nameCreditedOutlet("كشفت تقارير صحفية عن تفاصيل", "The spoiler lineup, courtesy of Fightful Select."), "كشف موقع Fightful Select عن تفاصيل");
  assert.equal(applyCorrections("ويلعب أكسيوم ضد غونتر"), "ويواجه أكسيوم غونتر");
  assert.equal(applyCorrections("يلعب فريق الأهلي ضد الزمالك"), "يلعب فريق الأهلي ضد الزمالك");
  assert.equal(applyCorrections("وفريق بيكسلاي"), "وفريق باكوساي");
});
