import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, mainWrestlerMissing, showOnWrongWeekday } from "../scripts/news-qa.ts";
import { decideLiveUpdate } from "../scripts/live-results-updater.ts";

const names = { "Renee Paquette": "رينيه باكيت", "Kazuchika Okada": "كازوتشيكا أوكادا", "Skye Blue": "سكاي بلو", "Jon Moxley": "جون موكسلي", "Nick Wayne": "نيك واين" };
const lines = [
  "Renee Paquette gets a response from Nick Wayne. Paquette asks again. Paquette leaves. Paquette is back with Wayne and Wayne talks.",
  "Copeland discusses Kazuchika Okada. He lost to Okada. Okada tells him to quit. Okada leaves.",
  "Skye Blue teams with Julia Hart. Blue League Match. Blue League Match. Blue League standings. Blue League Match.",
  "Jon Moxley vs. Nick Wayne. Moxley chops Wayne. Moxley wins. Moxley celebrates.",
  "Gold League Match: Jon Moxley def. Nick Wayne via pinfall",
].join("\n");

test("a play-by-play page's interviewer and talked-about names don't refuse the results report (#1738)", () => {
  assert.deepEqual(mainWrestlerMissing("فاز جون موكسلي على نيك واين", lines, names, lines), []);
  // a swapped name on a result line is still caught
  assert.deepEqual(mainWrestlerMissing("فاز داربي ألين على نيك واين", lines, names, lines), ["Jon Moxley"]);
  // an ordinary story keeps the old rule, and «Blue League» is not Skye Blue
  assert.deepEqual(mainWrestlerMissing("فاز جون موكسلي على نيك واين", lines, names), ["Renee Paquette", "Kazuchika Okada"]);
});

test("duals that refused the joint Dynamite/Collision report are reworded (#1738)", () => {
  for (const [bad, good] of [
    ["شهد عرضا AEW Dynamite وAEW Collision اللذان أقيما مساء 16 ديسمبر 2026 نزالات قوية.", "شهد عرض AEW Dynamite وAEW Collision الذي أقيم مساء 16 ديسمبر 2026 نزالات قوية."],
    ["تجددت المواجهة بين الصديقين السابقين كيفن نايت ومايك بيلي.", "تجددت المواجهة بين كيفن نايت ومايك بيلي."],
    ["رغم الاحترام المتبادل بين النجمتين، قدمت كل منهم أداء قويا.", "رغم الاحترام المتبادل بين النجمات، قدمت كل منهن أداء قويا."],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => i.code.startsWith("dual_")), []);
  }
});

test("a joint night is dated by the first show's day (#1738)", () => {
  assert.equal(showOnWrongWeekday("أقيم عرض AEW Dynamite وAEW Collision في عرض خاص استمر لثلاث ساعات يوم 16 ديسمبر 2026"), null);
  assert.ok(showOnWrongWeekday("أقيم عرض AEW Collision يوم 16 ديسمبر 2026"));
});

test("a refused live rewrite waits before it asks Gemini again (#1738)", () => {
  const now = 1_800_000_000_000;
  const e = { lastSeenHash: "a", lastChangeAt: now, generatedHash: "", generatedResults: 0, generatedLength: 10, lastRegenAt: 0, rewrites: 0 };
  const snap = { hash: "b", results: 14, length: 5000 };
  assert.equal(decideLiveUpdate(e, snap, now).rewrite, true);
  assert.equal(decideLiveUpdate({ ...e, lastRefusedAt: now - 3 * 60_000 }, snap, now).rewrite, false);
  assert.equal(decideLiveUpdate({ ...e, lastRefusedAt: now - 10 * 60_000 }, snap, now).rewrite, true);
});

test("«هانغمان بيدج» is \"Hangman\" Adam Page on the source's winner line (#1739)", async () => {
  const { unbackedOrEmptyMatches } = await import("../scripts/fightful-watcher.ts");
  const names = { "Hangman Page": "هانغمان بيدج", "Adam Page": "آدم بيدج", "Brody King": "برودي كينج" };
  const body = "**المواجهة الخامسة: نزال فردي**\nواجه هانغمان بيدج خصمه برودي كينج.\n\n🏆 **الفائز:** هانغمان بيدج\n";
  assert.deepEqual(unbackedOrEmptyMatches("Blue League Match: \"Hangman\" Adam Page def. Brody King via pinfall", body, names).unbacked, []);
  assert.equal(unbackedOrEmptyMatches("Blue League Match: Jay White def. Bandido via pinfall", body, names).unbacked.length, 1);
});

test("a side of four is «ثماني», and «W/ Live Updates» never reaches the headline (#1740)", async () => {
  await import("../scripts/fightful-watcher.ts");
  const body = "**المواجهة السادسة: نزال فرق سداسي**\nفاز فريق ذا دينجرس نيو ليفل على فريق ذا دون كاليس فاميلي (برايان كيج وإل كلون وجيك دويل ومارك ديفيس).\n";
  assert.match(applyCorrections(body), /نزال فرق ثماني/);
  const trio = body.replace(" ومارك ديفيس", "");
  assert.equal(applyCorrections(trio), trio);
  assert.equal(applyCorrections("نتائج عرض AEW Dynamite (16 ديسمبر 2026) مع تحديثات مباشرة"), "نتائج عرض AEW Dynamite (16 ديسمبر 2026)");
});
