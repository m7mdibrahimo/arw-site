// INCIDENTS #1923: Chelsea Green's surgery story: «وكلفته النزال» about a woman, «عظمة الحجاج», and two verbs with nothing between them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, costHerMatch } from "../scripts/news-qa.ts";

test("«cost her the match» is «كلفتها»", () => {
  const src = "Green challenged Stratton, where Monroe's interference cost her the match.";
  const out = costHerMatch("حيث تدخلت بليك مونرو وكلفته النزال.", src);
  assert.equal(out, "حيث تدخلت بليك مونرو وكلفتها النزال.");
  assert.equal(costHerMatch(out, src), out);
});

test("a man's or a mixed source is left alone", () => {
  const s = "تدخل رومان رينز وكلفه النزال.";
  assert.equal(costHerMatch(s, "Reigns cost him the match."), s);
  assert.equal(costHerMatch(s, "It cost her the title, then Reigns cost him the match."), s);
  assert.equal(costHerMatch(s, "It cost her the title, then Reigns cost Punk the match."), s);
});

test("the eye bone and the list of procedures read simply", () => {
  assert.equal(applyCorrections("تعرضها لكسر في عظمة الحجاج"), "تعرضها لكسر في عظمة محيط العين");
  assert.equal(applyCorrections("موضحة قائمة الإجراءات الطبية المعقدة التي خضعت لها تضمنت إصلاح الأربطة"), "موضحة قائمة الإجراءات الطبية المعقدة التي خضعت لها، وتضمنت إصلاح الأربطة");
});
