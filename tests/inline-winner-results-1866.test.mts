import { test } from "node:test";
import assert from "node:assert/strict";
import { dropInlineWinner } from "../scripts/news-qa.ts";
import { droppedMatchResults, winnerlessMatchSections } from "../scripts/fightful-watcher.ts";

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
