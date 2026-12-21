import { test } from "node:test";
import assert from "node:assert/strict";
import { fixArenaColiseo, titleVagueTopic, mascVerbBeforeWoman, checkArticle, applyCorrections } from "../scripts/news-qa.ts";

test("«the reason behind» without the reason is a vague headline (#1802)", () => {
  assert.ok(titleVagueTopic("السبب وراء فوز داميان بريست ببطولة الولايات المتحدة في WWE"));
  assert.ok(titleVagueTopic("أسباب خسارة غونتر أمام فين بالور في عرض WWE WrestlePalooza"));
  assert.equal(titleVagueTopic("سبب غياب رومان رينز يعود إلى إصابة في الظهر"), null);
  assert.equal(titleVagueTopic("تايا فالكيري توضح أسباب قرار رحيلها عن AEW"), null);
  assert.equal(titleVagueTopic("WWE يمنح داميان بريست بطولة الولايات المتحدة لنقل تريك ويليامز إلى مستوى أعلى"), null);
});

test("Arena Coliseo is not Arena México (#1802)", () => {
  const bad = "في صالة أرينا مكسيكو في مدينة مكسيكو سيتي";
  assert.equal(fixArenaColiseo(bad, "episode from Arena Coliseo in Mexico City"), "في صالة أرينا كوليسيو في مدينة مكسيكو سيتي");
  assert.equal(fixArenaColiseo(bad, "at Arena México in Mexico City"), bad);
  assert.equal(fixArenaColiseo(bad, "Arena Coliseo on Saturday, Arena Mexico on Friday"), bad);
});

test("an accented letter glued to an Arabic name is a broken word (#1802)", () => {
  const codes = (b: string) => checkArticle("نتائج عرض CMLL", b).map((i) => i.code);
  assert.ok(codes("فاز كارما الأول على مكارá.").includes("mixed_script_word"));
  assert.ok(codes("فاز الفريق على إينفينيتو ومغنético.").includes("mixed_script_word"));
  assert.ok(!codes("فاز كارما الأول على ماكارا في عرض Sábado De Coliseo وÁngel de Oro.").includes("mixed_script_word"));
});

test("the lucha women take a feminine verb, and the broken phrases are corrected (#1802)", () => {
  assert.ok(mascVerbBeforeWoman("فاز بيرسيفوني على سكادي."));
  assert.equal(mascVerbBeforeWoman("فازت بيرسيفوني على سكادي."), null);
  assert.equal(applyCorrections("مسيرة طويلة قضتها غالبيتها بالشخصية الشريرة").trim(), "مسيرة طويلة قضت معظمها بالشخصية الشريرة");
});
