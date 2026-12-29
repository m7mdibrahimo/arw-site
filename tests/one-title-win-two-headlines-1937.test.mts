// INCIDENTS #1937: one title win told by the winners and by the losers went up twice, and The Usos/The Bloodline refused the RAW report.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, stableSwappedFromEnglish } from "../scripts/news-qa.ts";
import { clearlyDifferentStories, sameTitleWin } from "../scripts/fightful-watcher.ts";

const F = "The 946 (Cruz Montana &#038; Carmelo Hayes) Win WWE World Tag Titles On 12/28 WWE Raw";
const W = "946 Defeat Je'Von Evans & Penta, Capture World Tag Titles On Last WWE Raw Of 2026";

test("the winners' headline and the losers' headline are one title win", () => {
  assert.equal(sameTitleWin(W, F), true);
  assert.equal(clearlyDifferentStories(W, F), false);
});

test("another belt, another promotion, another day or no win stays a different story", () => {
  assert.equal(sameTitleWin(W, "Liv Morgan Wins WWE Women's World Title On 12/28 WWE Raw"), false);
  assert.equal(sameTitleWin(F, "FTR Win AEW World Tag Titles On 12/28"), false);
  assert.equal(sameTitleWin(F, "The Usos Win WWE World Tag Titles On 1/4 WWE Raw"), false);
  assert.equal(sameTitleWin(F, "Penta Reacts After Losing WWE World Tag Titles"), false);
  assert.equal(clearlyDifferentStories("CM Punk Qualifies For Money In The Bank", "Lash Legend Qualifies For Money In The Bank"), true);
});

test("a team and the stable it belongs to are not a swap", () => {
  const glossary = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
  const en = "The Bloodline ambushed Cruz Montana and Carmelo Hayes at ringside before the opening match of the show got under way.";
  assert.equal(stableSwappedFromEnglish(`هاجم ${glossary["The Usos"]} كروز مونتانا وكارميلو هايز قبل بداية النزال.`, en, glossary), null);
  assert.deepEqual(stableSwappedFromEnglish("هاجم فريق ذا 946 المصارع قبل بداية النزال.", en, glossary), { arabicOnly: ["The 946"], englishOnly: ["The Bloodline"] });
});

test("broken wording is repaired before publishing", () => {
  assert.equal(applyCorrections("ويعد هذا اللقب هو البطولات الأولى لكروز مونتانا"), "وهذا هو اللقب الأول لكروز مونتانا");
  assert.equal(applyCorrections("خلال عرض WWE RAW الافتتاحي للحدث"), "في افتتاح عرض WWE RAW");
  assert.equal(applyCorrections("قرب منطقة الحاصلين على الوقت"), "قرب منطقة ضابط الوقت");
  assert.equal(applyCorrections("اسم حلباتها القديم «دافينا روز»"), "اسمها القديم في الحلبة «دافينا روز»");
});
