// INCIDENTS #1950 — a lesson learned from a correction the checks refused, a viewing guide with a meaningless headline, headlines
// that keep the answer for the text, «مستوها», «سيناريوية», the weekly NXT called «NXT Live», Sapp hidden behind «تقارير صحفية».
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, sappNamed, titleVagueTopic, viewingGuideTitle, weeklyNxtNotTour } from "../scripts/news-qa";
import { lessonOf } from "../scripts/second-look";

const lesson = (en: string, wrong: string, right: string) => lessonOf({ field: "body", find: wrong, replace: right, reason: "", kind: "meaning", en, wrong, right } as any, `She won the ${en} last year.`);
test("a lesson never says more than its English phrase", () => {
  assert.equal(lesson("tag team championships", "بطولة الفرق", "بطولة WWE للسيدات للفرق"), null);
  assert.equal(lesson("tag team championships", "بطولة الأزواج", "بطولة الفرق للسيدات"), null);
  assert.ok(lesson("women's tag team championships", "بطولة الأزواج", "بطولة الفرق للسيدات"));
  assert.ok(lesson("walking down a flight of stairs", "خروجها من المدرجات", "نزولها على الدرج"));
});
test("a viewing guide's headline is built, not written", () => {
  const now = Date.parse("2026-12-29T13:00:00Z");
  assert.equal(viewingGuideTitle("مواعيد وقنوات وكتيب العرض", "WWE NXT Preview, Start Time, How To Watch, Location (12/29)", now), "دليل مشاهدة عرض WWE NXT الليلة: الموعد والقنوات الناقلة");
  assert.equal(viewingGuideTitle("x", "AEW Worlds End 2026 Preview, Start Time, How To Watch, Location (12/30)", now), "دليل مشاهدة عرض AEW Worlds End يوم 30 ديسمبر: الموعد والقنوات الناقلة");
  assert.equal(viewingGuideTitle("x", "WWE RAW Preview for December 29, 2026: Confirmed Matches, Start Time and How to Watch", now), "دليل مشاهدة عرض WWE RAW الليلة: الموعد والقنوات الناقلة");
  assert.equal(viewingGuideTitle("x", "WWE RAW Start Time Changed For December 28", now), "x");
  assert.equal(titleVagueTopic("دليل مشاهدة عرض WWE NXT الليلة: الموعد والقنوات الناقلة"), null);
});
test("a headline gives the answer it announces", () => {
  for (const bad of ["بايج تكشف عما أرعبها أكثر من التعرض لإصابة جديدة بعد عودتها إلى WWE", "ما يقال في الكواليس حول إصابة دومينيك ميستيريو في WWE"]) assert.ok(titleVagueTopic(bad), bad);
  for (const ok of ["ال ايه نايت يكشف عما تعلمه من العمل خلال جائحة كوفيد-19: يساعدك على الارتياح", "بايج: خوفي من الجماهير بعد عودتي إلى WWE كان أكبر من خوفي من الإصابة", "ما الذي قد تواجهه WWE إذا أدت وفاة برونسون ريد إلى دعوى قضائية؟"]) assert.equal(titleVagueTopic(ok), null, ok);
});
test("words", () => {
  assert.equal(applyCorrections("استعادة مستوها"), "استعادة مستواها");
  assert.equal(applyCorrections("استعادة مستواها ومستوى"), "استعادة مستواها ومستوى");
  assert.equal(applyCorrections("الإصابات السيناريوية"), "الإصابات التمثيلية");
  assert.equal(applyCorrections("سيناريوهات"), "سيناريوهات");
});
test("NXT Live is the tour; Sapp is named", () => {
  assert.equal(weeklyNxtNotTour("عرض WWE NXT Live الليلة", "Fightful will have live coverage of NXT"), "عرض WWE NXT الليلة");
  assert.equal(weeklyNxtNotTour("عرض WWE NXT Live", "at a WWE NXT Live event"), "عرض WWE NXT Live");
  assert.equal(sappNamed("وكشفت تقارير صحفية أن اسمه", "Speaking on Fightful's show, Sean Ross Sapp revealed that"), "وكشف شون روس ساب من موقع Fightful أن اسمه");
  assert.equal(sappNamed("وكشفت تقارير صحفية أن اسمه", "Sean Ross Sapp revealed that; PWInsider adds"), "وكشفت تقارير صحفية أن اسمه");
});
