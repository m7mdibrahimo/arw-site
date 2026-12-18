import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCorrections, fixBestOfFalls, fixDroppedSurnames, fixResultAboveHeading } from "../scripts/news-qa.ts";

// INCIDENTS #1785
const head = "أقيم العرض.\n\n---\n**المواجهة الأولى: نزال فردي**\n\nفاز أ على ب.\n\n🏆 **الفائز:** أ\n\n---\n";

test("a result written above its heading and again under it is kept once", () => {
  const out = applyCorrections(head + "فاز فريق ألي على فريق ج.\n\n**المواجهة الثانية: نزال فرق**\n\nفاز فريق آلي على فريق ج.\n\n🏆 **الفائزون:** آلي");
  assert.equal(out.match(/فاز فريق/g)?.length, 1);
  assert.match(out, /نزال فرق\*\*\n\nفاز فريق آلي على فريق ج\.\n\n🏆/);
});

test("with nothing under the heading, the sentence moves there; the opening stays", () => {
  const out = fixResultAboveHeading(head + "فاز فريق ج على د.\n\n**المواجهة الثانية: نزال فرق**\n\n🏆 **الفائزون:** ج");
  assert.match(out, /---\n\*\*المواجهة الثانية: نزال فرق\*\*\n\nفاز فريق ج على د\.\n\n🏆/);
  const opening = "---\nفاز أ باللقب في عرض قوي.\n\n**المواجهة الأولى: نزال فردي**\n\nفاز أ على ب.";
  assert.equal(fixResultAboveHeading(opening), opening);
  assert.equal(fixResultAboveHeading(head), head);
});

test("best of N falls", () => {
  assert.equal(fixBestOfFalls("نزال أفضل 7 من 13 تثبيت"), "نزال بنظام الأفضل من 13 جولة");
  assert.equal(fixBestOfFalls("نزال بنظام أفضل 2 من 3 تثبيتات"), "نزال بنظام الأفضل من 3 جولات");
});

test("a surname dropped from a results report comes back, only when the source always gives it", () => {
  const g = { "Allie Katch": "آلي كاتش", "Orange Cassidy": "أورانج كاسيدي", Allie: "آلي" };
  const body = "فاز فريق ألي، وأورانج كاسيدي على فريق ج.\n\n🏆 **الفائزون:** آلي، وأورانج كاسيدي";
  const src = "Allie Katch & Orange Cassidy def. X";
  assert.equal(fixDroppedSurnames(body, src, g), "فاز فريق آلي كاتش، وأورانج كاسيدي على فريق ج.\n\n🏆 **الفائزون:** آلي كاتش، وأورانج كاسيدي");
  assert.equal(fixDroppedSurnames(body, src + ". Allie won.", g), body);
});

test("tags glued by the copy editor are split too", () => {
  assert.match(readFileSync(new URL("../scripts/fightful-watcher.ts", import.meta.url), "utf8"), /splitGluedTags\(draft\.tags\)/);
});
