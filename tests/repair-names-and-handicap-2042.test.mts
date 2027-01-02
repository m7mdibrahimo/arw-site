import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, handicapNotSingles } from "../scripts/news-qa.ts";
import { editorialGuideForPrompt, proofreadPrompt } from "../scripts/editorial.ts";
import { reviewPrompt } from "../scripts/second-look.ts";
import { applyNamesGlossary } from "../scripts/fightful-watcher.ts";

test("a repaired sentence gets its names back from the glossary (#2042)", () => {
  assert.equal(applyNamesGlossary("رفض وضعه في نزال ضد The Miz وKit Wilson، قبل"), "رفض وضعه في نزال ضد ذا ميز وكيت ويلسون، قبل");
  const code = fs.readFileSync("scripts/fightful-watcher.ts", "utf-8");
  assert.match(code, /await repairWording\([\s\S]{0,500}applyNamesGlossary\(t\)/);
});

test("one against two is a handicap match, only when the source says so (#2042)", () => {
  const src = "Aldis refused to put him in a handicap situation";
  const text = "وضعه في نزال فردي ضد ذا ميز وكيت ويلسون، ثم";
  assert.equal(handicapNotSingles(text, src), "وضعه في نزال غير متكافئ ضد ذا ميز وكيت ويلسون، ثم");
  assert.equal(handicapNotSingles(text, "a match against them"), text);
  const one = "خاض نزال فردي ضد ذا ميز، وخسر";
  assert.equal(handicapNotSingles(one, src), one);
});

test("the frog splash and the near fall (#2042)", () => {
  assert.equal(applyCorrections("ضربة سوبر سار فراغ سبلاش ليحقق"), "ضربة سيفن ستار فروغ سبلاش ليحقق");
  assert.equal(applyCorrections("ضربة سبير كادت تمنحها الفوز بالعد حتى اثنين، قبل"), "ضربة سبير كادت تمنحها الفوز، قبل");
  assert.equal(applyCorrections("حقق الفوز بالعد حتى ثلاثة"), "حقق الفوز بالعد حتى ثلاثة");
});

test("the writer's opinion is nobody's statement, and a nickname stays (#2042)", () => {
  const src = "Ford delivered a Seven Star Frog Splash. QB1 is not a person. It's a mindset.";
  assert.match(editorialGuideForPrompt(src), /سيفن ستار فروغ سبلاش/);
  assert.match(proofreadPrompt({ title: "ع", body: "ن", tags: [] }, "t", src, "", []), /رأي كاتب المصدر مايتنسبش/);
  assert.match(reviewPrompt("ع", "ن", { title: "t", text: src }, ""), /رأي كاتب المصدر مايتنسبش/);
});
