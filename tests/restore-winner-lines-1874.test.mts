import { test } from "node:test";
import assert from "node:assert/strict";
import { droppedMatchResults, extraWinners, restoreWinnerLines, womenWinnerLabel, unbackedOrEmptyMatches, winnerlessMatchSections } from "../scripts/fightful-watcher.ts";

const NAMES = {
  "Jermaine Marbury": "جيرمين ماربري", "Kylie Alexa": "كايلي أليكسا", "Paris Van Dale": "باريس فان ديل", "Anthony Greene": "أنتوني غرين",
  "Dustin Waller": "داستن والر", "Bear Bronson": "بير برونسون", "Rain Conway": "رين كونواي", "Nick Battee": "نيك باتي",
};
const SRC = [
  "Spotlight Match: Jermaine Marbury def. AZ", "Kylie Alexa & Paris Van Dale def. Liviyah & Shannon Levangie", "Rain Conway def. Nick Battee",
  "Star Struck (Anthony Greene & Channing Thomas) def. The Residency (Nick Robles & Rex Lawless)", "Dustin Waller def. Julezee",
  "Bear Bronson & Bobby Casale def. Simply The Best (BRG & Oxx Adams)",
].join("\n");
const M: [string, string, string][] = [
  ["المواجهة الأولى: نزال تمهيدي", "فاز جيرمين ماربري على إيه زي.", "🏆 **الفائز:** جيرمين ماربري"],
  ["المواجهة الثانية: نزال فرق", "فازت كايلي أليكسا وباريس فان ديل على ليفيا وشانون ليفانجي.", "🏆 **الفائزات:** كايلي أليكسا وباريس فان ديل"],
  ["المواجهة الثالثة: نزال فردي", "هزم رين كونواي خصمه نيك باتي.", "🏆 **الفائز:** رين كونواي"],
  ["المواجهة الرابعة: نزال فرق", "هزم فريق ستار ستراك (أنتوني غرين وتشانينج توماس) فريق ذا ريزيدنسي (نيك روبلز وريكس لوليس).", "🏆 **الفائزون:** فريق ستار ستراك (أنتوني غرين وتشانينج توماس)"],
  ["المواجهة الخامسة: نزال فردي", "حقق داستن والر الفوز على جويلزي.", "🏆 **الفائز:** داستن والر"],
  ["المواجهة السادسة: نزال فرق", "فاز بير برونسون وبوبي كاسال على فريق سيمبلي ذا بيست (بي آر جي وأوكس آدامز).", "🏆 **الفائزون:** بير برونسون وبوبي كاسال"],
];
const report = (withWinners: boolean) => "أقيم العرض في رود آيلاند.\n\n" + M.map(([h, s, w]) => `---\n\n**${h}**\n\n${s}${withWinners ? `\n\n${w}` : ""}`).join("\n\n");
const fix = (src: string, body: string) => restoreWinnerLines(src, body, NAMES, ["كايلي أليكسا"]);

test("Wrestling Open RI: each match's own sentence gives its winner line back (#1874)", () => {
  assert.equal(winnerlessMatchSections(report(false)), true);
  const out = fix(SRC, report(false));
  assert.equal(out, report(true));
  assert.equal(winnerlessMatchSections(out), false);
  assert.deepEqual(droppedMatchResults(SRC, out, NAMES), []);
  assert.deepEqual(unbackedOrEmptyMatches(SRC, out, NAMES).unbacked, []);
  assert.equal(extraWinners(SRC, out), 0);
});

test("a report already right stays as it is (#1874)", () => {
  assert.equal(fix(SRC, report(true)), report(true));
});

test("no winner is written when the source does not say so (#1874)", () => {
  const one = (s: string) => `**المواجهة الأولى: نزال فردي**\n\n${s}`;
  // not finished yet, the loser written as the winner, and a sentence that names no winner
  assert.equal(fix("Dustin Waller vs. Rain Conway\nBear Bronson def. AZ", one("فاز داستن والر على رين كونواي.")), one("فاز داستن والر على رين كونواي."));
  assert.equal(fix(SRC, one("فاز نيك باتي على رين كونواي.")), one("فاز نيك باتي على رين كونواي."));
  assert.equal(fix(SRC, one("واجه داستن والر جويلزي.")), one("واجه داستن والر جويلزي."));
});

test("the publishing path uses it (#1874)", async () => {
  const { readFileSync } = await import("node:fs");
  assert.match(readFileSync("scripts/fightful-watcher.ts", "utf-8"), /body: womenWinnerLabel\(restoreWinnerLines\(sourceLines, draft\.body\)\)/);
});

test("a winner line that names only women is feminine (#1875)", () => {
  const women = ["كايلي أليكسا", "باريس فان ديل"];
  assert.equal(womenWinnerLabel("🏆 **الفائزون:** كايلي أليكسا وباريس فان ديل", women), "🏆 **الفائزات:** كايلي أليكسا وباريس فان ديل");
  assert.equal(womenWinnerLabel("🏆 **الفائز:** كايلي أليكسا", women), "🏆 **الفائزة:** كايلي أليكسا");
  for (const t of ["🏆 **الفائزون:** كايلي أليكسا وداستن والر", "🏆 **الفائز:** داستن والر", "🏆 **الفائزون:** فريق كايلي أليكسا"]) assert.equal(womenWinnerLabel(t, women), t);
});
