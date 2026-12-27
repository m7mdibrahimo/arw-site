// INCIDENTS #1913: a veteran's «مسيرة قتالية», «حكمة» for safety, an outlet hidden as «تقارير صحفية», «فيديو نشرها».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nameCreditedOutlet, safetyNotWisdom, veteranNotFighter } from "../scripts/news-qa.ts";

test("military service is not a fighting career", () => {
  const src = "Carleton was a U.S. Air Force veteran, electrician, and school board member.";
  assert.equal(veteranNotFighter("وتحدث عن مسيرة جده القتالية والمهنية.", src), "وتحدث عن مسيرة جده العسكرية والمهنية.");
  assert.equal(veteranNotFighter("وتحدث عن مسيرته القتالية.", src + " He was an MMA fighter."), "وتحدث عن مسيرته القتالية.");
  assert.equal(veteranNotFighter("وتحدث عن مسيرته القتالية.", "The veteran wrestler spoke."), "وتحدث عن مسيرته القتالية.");
});

test("questioning the safety is not questioning the wisdom", () => {
  const src = "He also questioned the safety of airing shows in the Middle East with the wars currently going on in the area.";
  const b = "كما شكك في حكمة إقامة العروض في الشرق الأوسط في ظل الأوضاع الراهنة.";
  assert.equal(safetyNotWisdom(b, src), "كما شكك في سلامة إقامة العروض في الشرق الأوسط في ظل الحروب الدائرة هناك.");
  assert.equal(safetyNotWisdom(b, "He questioned the wisdom of it."), b);
});

test("Fightful Select is named; WrestleVotes on Fightful Select stays WrestleVotes", () => {
  const b = "وأكدت تقارير صحفية أن البطل السابق يعمل في AEW.";
  assert.equal(nameCreditedOutlet(b, "According to Fightful Select's Sean Ross Sapp, Callihan has been working."), "وأكد موقع Fightful Select أن البطل السابق يعمل في AEW.");
  assert.equal(nameCreditedOutlet(b, "WrestleVotes on Fightful Select reports, “he works there”."), "وأكد موقع WrestleVotes أن البطل السابق يعمل في AEW.");
  assert.equal(nameCreditedOutlet(b, "According to Fightful Select and PWInsider, he works there."), b);
});

test("a video is masculine, a joined حال keeps its ending", () => {
  assert.equal(applyCorrections("عن ميستيكو في فيديو نشرها عبر قناته"), "عن ميستيكو في فيديو نشره عبر قناته");
  assert.equal(applyCorrections("عن ميستيكو في مقطع فيديو نشرها عبر قناته"), "عن ميستيكو في مقطع فيديو نشره عبر قناته");
  assert.equal(applyCorrections("مقاطع فيديو نشرها عبر قناته"), "مقاطع فيديو نشرها عبر قناته");
  assert.equal(applyCorrections("لافتا إلى ويل أوسبراي، ومؤكد أن ميستيكو موهوب."), "لافتا إلى ويل أوسبراي، ومؤكدا أن ميستيكو موهوب.");
});
