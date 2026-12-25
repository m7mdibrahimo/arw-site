import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, dropInlineWinner } from "../scripts/news-qa.ts";
import { droppedMatchResults, unbackedOrEmptyMatches, winnerlessMatchSections } from "../scripts/fightful-watcher.ts";

const SOURCE = "Ace Austin def. 1 Called Manders\nIsla Dawn def. Janai Kai\nEmi Sakura def. Xanti Li";
const report = (w: (label: string, name: string) => string) => [
  "**المواجهة الأولى: نزال فردي**", `فاز إيس أوستن على ون كولد ماندرز.${w("الفائز", "إيس أوستن")}`,
  "**المواجهة الثانية: نزال فردي**", `فازت آيلا داون على جاناي كاي.${w("الفائزة", "آيلا داون")}`,
  "**الحدث الرئيسي (Main Event): نزال فردي**", `فازت إيمي ساكورا على زانتي لي.${w("الفائزة", "إيمي ساكورا")}`,
].join("\n\n");

test("winners written on the match's own line are moved to their line, never deleted (#1866)", () => {
  const wanted = report((l, n) => `\n\n🏆 **${l}:** ${n}`);
  for (const inline of [report((l, n) => ` 🏆 **${l}:** ${n}`), report((l, n) => ` 🏆 ${l}: ${n}`), report((l, n) => ` 🏆 **${l}**: ${n}`)]) {
    const out = dropInlineWinner(inline);
    assert.equal(out, wanted);
    assert.equal(winnerlessMatchSections(out), false);
    assert.deepEqual(droppedMatchResults(SOURCE, out), []);
  }
});

test("a report already right, and a report with one inline winner (#1866)", () => {
  const right = report((l, n) => `\n\n🏆 **${l}:** ${n}`);
  assert.equal(dropInlineWinner(right), right);
  const mixed = right.replace("ماندرز.\n\n🏆", "ماندرز. 🏆");
  assert.equal(dropInlineWinner(mixed), right);
});

test("«A.R. Fox» in the source is «AR Fox» of the glossary: his win is not made up (#1866)", () => {
  const names = { "AR Fox": "إيه آر فوكس", "Darian Bengston": "داريان بينغستون", "Isla Dawn": "آيلا داون", "Janai Kai": "جاناي كاي" };
  const body = "**المواجهة الأولى: نزال فردي**\n\nفاز إيه آر فوكس على داريان بينغستون.\n\n🏆 **الفائز:** إيه آر فوكس";
  const short = "Isla Dawn def. Janai Kai A.R. Fox def. Darian Bengston";
  const long = `${"Ring of Honor aired the latest episode of ROH TV. ".repeat(14)}${short}`;
  for (const src of [short, long]) assert.deepEqual(unbackedOrEmptyMatches(src, body, names).unbacked, []);
  assert.equal(unbackedOrEmptyMatches("A.R. Fox vs. Darian Bengston\nIsla Dawn def. Janai Kai", body, names).unbacked.length, 1);
});

test("The Lethal Twist is «ذا ليثال تويست» (#1866)", () => {
  assert.equal(applyCorrections("فريق ذا ليثال تيست"), "فريق ذا ليثال تويست");
});

test("the team MxM TV is not the channel MTV, and Taven and Bennett keep one name (#1866)", () => {
  assert.equal(applyCorrections("فريق إم إكس إم تي في"), "فريق إم إكس إم تي في");
  assert.equal(applyCorrections("فريق إم إكس MTV"), "فريق إم إكس إم تي في");
  assert.equal(applyCorrections("عبر قناة إم تي في"), "عبر قناة MTV");
  assert.equal(applyCorrections("ماثيو تافين ومايكل بينيت"), "مات تافن ومايك بينيت");
});
