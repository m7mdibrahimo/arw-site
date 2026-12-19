import { test } from "node:test";
import assert from "node:assert/strict";
import { findDuplicateCandidates } from "../scripts/editorial.ts";
import { applyCorrections, fixFormerTntChampion, nameTheProgramme, seriesTitleTranslated } from "../scripts/news-qa.ts";

// INCIDENTS #1791
test("a statement story with a plural or dual verb is compared with the older telling", () => {
  const now = Date.parse("2026-12-19T00:15:00Z");
  const tags = ["AEW", "كريس ستاتلاندر", "هارلي كاميرون", "توني ستورم"];
  const first = { file: "a", title: "هارلي كاميرون وكريس ستاتلاندر: لم نهاجم توني ستورم ولا نعرف من فعل ذلك", body: "نص آخر تماما", tags, date: now - 57 * 3600_000 } as any;
  for (const verb of ["ينفين", "تنفيان", "ينفون", "تكشفان"])
    assert.equal(findDuplicateCandidates({ title: `كريس ستاتلاندر وهارلي كاميرون ${verb} مهاجمة توني ستورم`, body: "نص الخبر الجديد", tags }, [first], now).length, 1, verb);
  assert.equal(findDuplicateCandidates({ title: "كريس ستاتلاندر وهارلي كاميرون في نزال أمام توني ستورم", body: "نص الخبر الجديد", tags }, [first], now).length, 0);
});

test("a series named before the word «series» keeps its English name", () => {
  const src = "AEW has been drumming up some hype with \"The Toni Storm Tapes,\" a five-part series of YouTube specials.";
  assert.deepEqual(seriesTitleTranslated("سلسلة بعنوان «توني ستورم الترام»", src), ["The Toni Storm Tapes"]);
  assert.deepEqual(seriesTitleTranslated("سلسلة بعنوان The Toni Storm Tapes", src), []);
  assert.equal(applyCorrections("بعنوان توني ستورم الترام، ومن"), "بعنوان The Toni Storm Tapes، ومن");
});

test("the outlet, the belt and the move are named as the source has them", () => {
  assert.equal(nameTheProgramme("وفي مقابلة صحفية، سئلت كاميرون.", "In an interview with TVInsider, the two were asked."), "وفي مقابلة مع موقع TVInsider، سئلت كاميرون.");
  assert.equal(fixFormerTntChampion("وتابع بطل AEW السابق بنشر صورة", "The former TNT Champion followed up with another photo."), "وتابع بطل TNT السابق بنشر صورة");
  const world = "The former TNT Champion met former AEW World Champion MJF.";
  assert.equal(fixFormerTntChampion("بطل AEW السابق", world), "بطل AEW السابق");
  assert.equal(applyCorrections("بعد تنفيذ حركتي \"كوفين دروب\". لم"), "بعد تنفيذ حركة Coffin Drop مرتين. لم");
  assert.equal(applyCorrections("بعد تنفيذ حركتي Codebreaker وOblivion."), "بعد تنفيذ حركتي Codebreaker وOblivion.");
  assert.equal(applyCorrections("سئلت حاملات لقب AEW عما إذا كانت لأي منهم يد"), "سئلت حاملات لقب AEW عما إذا كانت لأي منهن يد");
});
