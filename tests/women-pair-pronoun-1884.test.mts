// INCIDENTS #1884: «تجربتهم» for two women, «المعموري» for Memorial, and the outlet's praise put in the wrestler's mouth.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, outletPraiseNotHisWords } from "../scripts/news-qa.ts";

test("a pair of women takes «-هن»", () => {
  assert.ok(autoFix("تحدثت كل من هارلي كاميرون وكريس ستاتلاندر عن تجربتهما في النزال.").includes("عن تجربتهن في"));
  assert.ok(autoFix("دافعت كريس ستاتلاندر وهارلي كاميرون عن لقبهم أمام الفريق.").includes("عن لقبهن أمام"));
  assert.ok(autoFix("أبدت نيا جاكس ولاش ليجند استياءهم من القرار.").includes("استياءهن من"));
});

test("men, or women listed with a man, stay as they are", () => {
  for (const s of ["تحدث كل من كيفن أوينز وسامي زين عن تجربتهم في النزال.", "تحدث كل من سامي زين وهارلي كاميرون وكريس ستاتلاندر عن تجربتهم في النزال."])
    assert.ok(autoFix(s).includes("تجربتهم"), s);
});

test("André the Giant Memorial Battle Royal, and ideas that were left out", () => {
  const fix = (s: string) => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
  assert.equal(fix("شارك في نزال أندريه ذا جاينت المعموري لعام 2026"), "شارك في باتل رويال أندريه ذا جاينت التذكاري لعام 2026");
  assert.ok(fix("أضافت أن النزال شهد أفكارا عنيفة كثيرة تم الاستغناء عنها لعدم توفر الأدوات.").includes("أن هناك أفكارا عنيفة كثيرة تم الاستغناء عنها في النزال"));
});

test("praise the outlet wrote is news, not the wrestler's words", () => {
  const body = "كشف هيل أن مشاركته كانت مفاجأة، مشيرا إلى أنه نال إعجاب الجماهير عبر الإنترنت.";
  assert.ok(outletPraiseNotHisWords(body, "It surprised even him. Based on the online fan consensus, Hill impressed the fanbase, even though Fatu won.").includes("مفاجأة، ونال إعجاب الجماهير"));
  assert.equal(outletPraiseNotHisWords(body, "Hill said he impressed the fans."), body);
  assert.equal(outletPraiseNotHisWords(body, "It surprised even him."), body);
});
