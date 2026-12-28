// INCIDENTS #1932: a doubled first letter is put right, "work ethic" is not morals, «يكشف السبب الحقيقي» hides the reason.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, fixDoubledFirstLetter, titleVagueTopic, workEthicNotMorals } from "../scripts/news-qa.ts";
import { applyNamesGlossary, womenWinnerLabel } from "../scripts/fightful-watcher.ts";

test("a doubled first letter is put right instead of refusing the story", () => {
  const fixed = applyCorrections("حول ما إذا كان ظظهوره المفاجئ قد أربك شركته");
  assert.equal(fixed, "حول ما إذا كان ظهوره المفاجئ قد أربك شركته");
  assert.ok(!checkArticle("عنوان الخبر عن النزال", fixed).some((i) => i.code === "doubled_first_letter"));
  assert.equal(fixDoubledFirstLetter("في ععداوة، والششهيرة، بصصحبة، وررودز، وأأنشطته"), "في عداوة، والشهيرة، بصحبة، ورودز، وأنشطته");
  for (const ok of ["ممكن وتتويج", "ففاز", "ككل", "بددت", "الببغاء", "الممثل", "للسيدات", "اللقب", "وولف"]) assert.equal(fixDoubledFirstLetter(ok), ok);
});

test("work ethic is how hard she works, not her morals", () => {
  const src = "Steele's release had nothing to do with her work ethic.";
  assert.equal(workEthicNotMorals("لم يكن سببه سوء أخلاقها في العمل", src), "لم يكن سببه قلة جديتها في العمل");
  assert.equal(workEthicNotMorals("أشاد بأخلاقيات العمل لديها", src), "أشاد بالجدية في العمل لديها");
  assert.equal(workEthicNotMorals("سوء أخلاقها في العمل", "She was rude."), "سوء أخلاقها في العمل");
});

test("a headline that promises «السبب الحقيقي» says it", () => {
  assert.ok(titleVagueTopic("ديف ميلتزر يكشف السبب الحقيقي وراء استغناء WWE عن تايرا مي ستيل"));
  assert.equal(titleVagueTopic("ديف ميلتزر: WWE استغنى عن تايرا مي ستيل لأنه لم ير فيها إمكانات كافية"), null);
  assert.equal(titleVagueTopic("انشغال تريبل إتش في الصيف وراء عودة شعره بعد سنوات من الحلاقة الكاملة"), null);
});

test("The Elite Observer is a paper's name, not the stable", () => {
  assert.equal(applyCorrections(applyNamesGlossary("قمصان The Elite Observer عبر ShopAEW")), "قمصان The Elite Observer عبر ShopAEW");
});

test("the names of the Sareee-ISM report are in the glossary, and its winners take the feminine label", () => {
  assert.equal(applyNamesGlossary("Kizuna Tanaka vs Sareee"), "كيزونا تاناكا vs ساري");
  assert.equal(applyNamesGlossary("عرض Sareee-ISM Chapter XIII"), "عرض Sareee-ISM Chapter XIII");
  assert.equal(womenWinnerLabel("🏆 **الفائزون:** تشيهيرو هاشيموتو وتاكومي إيروها"), "🏆 **الفائزات:** تشيهيرو هاشيموتو وتاكومي إيروها");
});
