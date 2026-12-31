import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { checkArticle, splitGluedResult, wrestlerNotInSource } from "../scripts/news-qa.ts";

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
