import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { checkArticle, fixPeopleDuals, splitGluedResult, wrestlerNotInSource } from "../scripts/news-qa.ts";
import { restoreWinnerLines, sentenceForBareWinner } from "../scripts/fightful-watcher.ts";

// INCIDENTS #1993: Fightful wrote «Tala Tonga» next to «Tama Tonga», and the right «تالا تونغا» was refused 21 times.
const pad = " Kevin Owens def. Gunther. Shiloh Hill def. Kit Wilson. Steel Cage Match: Cody Rhodes def. Baron Corbin.".repeat(3);
const story = "احتفظ فريق إم إف تي (تاما تونغا وتالا تونغا) ببطولة الفرق.";
const gl = { "Tama Tonga": "تاما تونغا", "Talla Tonga": "تالا تونغا" };

test("the source's one-letter spelling of the same man is not a swapped name", () => {
  const src = "The MFTs (Tama Tonga & Tala Tonga) (c) def. The Street Profits." + pad;
  assert.deepEqual(wrestlerNotInSource(story, src, gl), []);
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
  assert.ok(!wrestlerNotInSource(story, src, names).some(n => /Tonga/.test(n)));
});

test("a relative the source never names is still refused", () => {
  assert.deepEqual(wrestlerNotInSource(story, "The MFTs (Tama Tonga & Tonga Loa) won." + pad, gl), ["Talla Tonga"]);
  assert.deepEqual(wrestlerNotInSource(story, "The MFTs (Talla Tonga & JC Mateo) won." + pad, gl), ["Tama Tonga"]);
});

test("winner and loser glued together are split by the winner's own line", () => {
  const glued = "**المواجهة الأولى: نزال فردي**\n\nهزم كيفن أوينز غونتر.\n\n🏆 **الفائز:** كيفن أوينز";
  const has = (b: string) => checkArticle("نتائج", b, []).some(i => i.code === "glued_result_names");
  assert.ok(has(glued));
  const fixed = splitGluedResult(glued);
  assert.ok(fixed.includes("\nفاز كيفن أوينز على غونتر.\n"));
  assert.ok(!has(fixed));
  assert.ok(splitGluedResult("هزمت ريو بولين.\n🏆 **الفائزة:** ريو").startsWith("فازت ريو على بولين."));
  for (const ok of ["هزم كيفن أوينز خصمه غونتر.\n\n🏆 **الفائز:** كيفن أوينز", "هزم كيفن أوينز غونتر.\n\n🏆 **الفائز:** غونتر", "هزم كيفن أوينز غونتر.", "هزم تاما تونغا وتالا تونغا.\n🏆 **الفائز:** تاما تونغا"])
    assert.equal(splitGluedResult(ok), ok);
});

test("a title kept «بعد فوزه على» and «هزم فريق X فريق Y» get their winner line back", () => {
  const source = [
    "WWE Tag Team Championship: The MFTs (Tama Tonga & Tala Tonga) (c) def. The Street Profits (Angelo Dawkins & Montez Ford) and The War Raiders (Erik & Ivar)",
    "Charlotte Flair, Tatum Paxley & Giulia def. Fatal Influence (Jacy Jayne, Fallon Henley & Lainey Reid)",
    "WWE United States Championship: Damian Priest (c) def. Trick Williams",
  ].join("\n");
  const body = "**المواجهة الأولى: بطولة WWE للفرق**\n\nاحتفظ فريق إم إف تي (تاما تونغا وتالا تونغا) باللقب بعد فوزه على فريق ستريت بروفتس (أنجيلو داوكينز ومونتيز فورد) وفريق وار رايدرز (إريك وإيفار).\n\n"
    + "**المواجهة الثانية: نزال فرق**\n\nهزم فريق شارلوت فلير وتايتوم باكسلي وجوليا فريق فايتال إنفلوينس (جايسي جاين وفالون هينلي ولايني ريد).\n\n"
    + "**المواجهة الثالثة: بطولة الولايات المتحدة**\n\nاحتفظ داميان بريست باللقب بعد فوزه على تريك ويليامز.\n";
  const out = restoreWinnerLines(source, body);
  assert.match(out, /🏆 \*\*الفائزون:\*\* فريق إم إف تي \(تاما تونغا وتالا تونغا\)\n/);
  assert.match(out, /🏆 \*\*الفائزات:\*\* فريق شارلوت فلير وتايتوم باكسلي وجوليا\n/);
  assert.match(out, /🏆 \*\*الفائز:\*\* داميان بريست(?:\n|$)/);
  // the story's winner is the source's loser: nothing is written, the check still refuses it
  const wrong = "**المواجهة الأولى: بطولة الولايات المتحدة**\n\nاحتفظ تريك ويليامز باللقب بعد فوزه على داميان بريست.\n";
  assert.equal(restoreWinnerLines(source, wrong), wrong);
});

test("the winner comes from the source's result line whatever the sentence's wording", () => {
  const source = "WWE Tag Team Championship: The MFTs (Tama Tonga & Tala Tonga) (c) def. The Street Profits (Angelo Dawkins & Montez Ford) and The War Raiders (Erik & Ivar)\n"
    + "WWE United States Championship: Damian Priest (c) def. Trick Williams\nSteel Cage Match: Cody Rhodes def. Baron Corbin";
  const m = (h: string, t: string) => `**${h}**\n${t}\n\n`;
  const out = restoreWinnerLines(source, m("المواجهة الأولى: بطولة WWE للفرق", "دافع فريق ذا إم إف تي (تاما تونغا وتالا تونغا) عن لقبهم بنجاح ضد فريق ستريت بروفتس (أنجيلو داوكينز ومونتيز فورد).")
    + m("المواجهة الثانية: بطولة الولايات المتحدة", "دافع داميان بريست عن لقبه بنجاح ضد تريك ويليامز.")
    + m("الحدث الرئيسي (Main Event): نزال قفص حديدي", "انتهى النزال بفوز كودي رودز على بارون كوربين."));
  assert.match(out, /🏆 \*\*الفائزون:\*\* تاما تونغا وتالا تونغا\n/);
  assert.match(out, /🏆 \*\*الفائز:\*\* داميان بريست\n/);
  assert.match(out, /🏆 \*\*الفائز:\*\* كودي رودز\n/);
  // the sentence gives the win to the loser, or tells no result: left for the check
  for (const t of ["انتهى النزال بفوز بارون كوربين على كودي رودز.", "واجه كودي رودز خصمه بارون كوربين داخل القفص."]) {
    const b = m("الحدث الرئيسي: نزال قفص حديدي", t);
    assert.equal(restoreWinnerLines(source, b), b);
  }
});

test("«واتخذا القرارات» is a plural", () => {
  assert.equal(fixPeopleDuals("واتخذا القرارات الصحيحة"), "واتخذوا القرارات الصحيحة");
  assert.equal(fixPeopleDuals("اختيارا موفقا واستعدادا كبيرا"), "اختيارا موفقا واستعدادا كبيرا");
});

test("a match with only its winner line gets its sentence from the source", () => {
  const source = "Kevin Owens def. Gunther\nCharlotte Flair, Tatum Paxley & Giulia def. Fatal Influence (Jacy Jayne, Fallon Henley & Lainey Reid)\nKit Wilson def. Some Unknown Man";
  const bare = "**المواجهة الأولى: نزال فردي**\n\n🏆 الفائز: كيفن أوينز.\n\n**المواجهة الثانية: نزال فرق**\n\n🏆 **الفائزات:** شارلوت فلير وتايتوم باكسلي وجوليا\n";
  const out = sentenceForBareWinner(source, bare);
  assert.ok(out.includes("نزال فردي**\n\nفاز كيفن أوينز على غونتر.\n\n🏆"));
  assert.ok(out.includes("فازت شارلوت فلير وتايتوم باكسلي وجوليا على جايسي جاين وفالون هينلي ولايني ريد.\n\n🏆"));
  assert.ok(!checkArticle("نتائج", out, []).some(i => i.code === "match_without_text"));
  assert.equal(sentenceForBareWinner(source, out), out);
  // another winner than the source's, or a loser the glossary doesn't know
  for (const w of ["غونتر", "كيت ويلسون"]) {
    const b = `**المواجهة الأولى: نزال فردي**\n\n🏆 **الفائز:** ${w}\n`;
    assert.equal(sentenceForBareWinner(source, b), b);
  }
});
