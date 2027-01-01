// INCIDENTS #2035 — the ROH TV report and a Russo story were refused on every try, and three small slips went live.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, fixTimeDuals, mainEventNotLastResult, mainWrestlerMissing, retainedMeansDefeated } from "../scripts/news-qa.ts";
import { extraWinners, htmlToResultLines } from "../scripts/fightful-watcher.ts";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
const html = `<p>Robyn Renegade def. Corinne Joy</p><p>Isla Dawn def. B3CCA</p><p>ROH Men&#8217;s Pure Championship: Lee Moriarty (c) vs. &#8220;Main Man&#8221; Oro Annan to retain the title.</p>`;
const body = `**المواجهة الأولى: نزال فردي**\n\n🏆 **الفائزة:** روبن رينيجيد\n\n**المواجهة الثانية: نزال فردي**\n\nفازت ${names["Isla Dawn"]} على بيكا.\n\n🏆 **الفائزة:** ${names["Isla Dawn"]}\n\n**الحدث الرئيسي: بطولة ROH Pure**\n\n🏆 **الفائز:** ${names["Lee Moriarty"]}`;

test("«X (c) vs. Y to retain the title» is a result: the report is neither out of order nor one winner over", () => {
  const src = htmlToResultLines(html);
  assert.match(src, /Lee Moriarty \(c\) def\. "Main Man" Oro Annan to retain/);
  assert.equal(mainEventNotLastResult(body, src, names), null);
  assert.equal(extraWinners(src, body), 0);
});

test("a match that has not happened stays a match", () => {
  for (const t of ["Lee Moriarty (c) vs. Oro Annan", "Lee Moriarty (c) vs. Oro Annan, who looks to retain", "Moriarty (c) vs. Annan. Moriarty hopes to retain", "Moriarty (c) vs. Annan is next as he tries to retain", "Moriarty (c) def. Annan to retain"]) assert.equal(retainedMeansDefeated(t), t);
});

test("a company boss named in passing may be left out, a headline about them may not", () => {
  const text = "AEW would win, not because of anything Tony Khan is doing. Vince Russo thinks Tony Khan gets the last laugh. It gives Tony Khan a chance at SoFi Stadium in Los Angeles, and the location could work in Khan's favor, Russo said on his show this week about the two events.";
  const story = "يتوقع فينس روسو تفوق عرض AEW Revolution.";
  assert.deepEqual(mainWrestlerMissing(story, `Vince Russo Predicts AEW Revolution Will Win\n${text}`, names), []);
  assert.deepEqual(mainWrestlerMissing(story, `Tony Khan Gets The Last Laugh\n${text}`, names), ["Tony Khan"]);
});

test("the small slips are put right, and right words stay", () => {
  assert.equal(applyCorrections("بث المصارعة، لبيبدأ العرض"), "بث المصارعة، ليبدأ العرض");
  assert.equal(applyCorrections("وكذكر بأنه هزم كريس"), "ويذكر أنه هزم كريس");
  for (const t of ["تصريحات لبيكي لينش", "أفضل أداء لبيدج", "خطة لبيع التذاكر", "ليبدأ العرض"]) assert.equal(applyCorrections(t), t);
  assert.equal(fixTimeDuals("وأمامه خمس سنوات وشهرين و13 يوما لتحقيق"), "وأمامه أكثر من خمس سنوات لتحقيق");
  assert.equal(fixTimeDuals("غاب لخمس سنوات وشهرين."), "غاب لأكثر من خمس سنوات.");
  assert.equal(fixTimeDuals("غاب خمس سنوات وعاد بعد 13 يوما"), "غاب خمس سنوات وعاد بعد 13 يوما");
});
