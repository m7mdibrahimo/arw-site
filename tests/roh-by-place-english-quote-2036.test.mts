// INCIDENTS #2036 — the ROH TV report lost two winner lines, and a quote left in English could never be repaired.
import { test } from "node:test";
import assert from "node:assert/strict";
import { restoreWinnerLines } from "../scripts/fightful-watcher.ts";
import { brokenPieces, repairIsSafe, repairWording } from "../scripts/editorial.ts";

const SRC = "Michael Oku def. Soleil\nBrady Booker def. Tyler Shoop\nMina Shirakawa challenges Steph De Lander.\nJulissa Mexa def. Remi Reade";
const NAMES = { "Michael Oku": "مايكل أوكو", "Mina Shirakawa": "مينا شيراكاوا", "Steph De Lander": "ستيف دي لاندر" };
const body = (b: string, c: string) => `**المواجهة الأولى: نزال فردي**\n\nهزم مايكل أوكو خصمه سوليل.\n\n🏆 **الفائز:** مايكل أوكو\n\n**المواجهة الثانية: نزال فردي**\n\nفاز بوكر على تايلور شوب.${b}\n\nتحدت مينا شيراكاوا منافستها ستيف دي لاندر.\n\n**المواجهة الثالثة: نزال فردي**\n\nهزمت جوليسا ميخا منافستها ريمي ريد.${c}`;

test("a segment told after a match does not hide whose match it is", () => {
  assert.equal(restoreWinnerLines(SRC, body("", ""), NAMES, []), body("\n\n🏆 **الفائز:** بوكر", "\n\n🏆 **الفائزة:** جوليسا ميخا"));
});

test("a winner written by the surname gets the full name of the source's winner", () => {
  assert.equal(restoreWinnerLines(SRC, body("", ""), { ...NAMES, "Brady Booker": "برادي بوكر" }, []), body("\n\n🏆 **الفائز:** برادي بوكر", "\n\n🏆 **الفائزة:** جوليسا ميخا"));
});

test("matches told in another order get no line by their place", () => {
  const src = "Brady Booker def. Tyler Shoop\nMichael Oku def. Soleil\nJulissa Mexa def. Remi Reade";
  assert.equal(restoreWinnerLines(src, body("", ""), NAMES, []), body("", ""));
});

const before = "> This old bull still has alot of fight in him!!!!!! We made magic something that people will remember forever.";
const after = "> هذا الثور العجوز ما زال يملك الكثير من القتال. لقد صنعنا شيئا سيتذكره الناس إلى الأبد.";
const source = before.slice(2);

test("a quote left in English is sent whole and its translation is taken", async () => {
  const a = { title: "براون ستروومان يتوعد بالعودة", body: `كتب براون ستروومان رسالة إلى جمهوره.\n\n${before}`, tags: [] };
  assert.deepEqual(brokenPieces(a, ["english_quote"]).map(p => p.text), [before]);
  const r = await repairWording(a, ["english_quote"], source, async () => JSON.stringify({ fixed: [{ id: 0, text: after }] }));
  assert.ok(r.article.body.endsWith(after));
});

test("half a translation, an invented figure or a lost quote mark is not taken", () => {
  for (const t of ["> هذا الثور العجوز We made magic something that people will remember forever.", after.replace("العجوز", "العجوز منذ 2019"), after.slice(2)])
    assert.equal(repairIsSafe(before, t, ["english_quote"], source), false, t);
});
