import { test } from "node:test";
import assert from "node:assert/strict";
import { mainWrestlerMissing } from "../scripts/news-qa.ts";

// INCIDENTS #1981: every «World Champion» in the awards story was counted as the surname of Maya World.
const names = { "Maya World": "مايا وورلد", "Nick Wayne": "نيك واين" };
const awards = "Penta became a World Tag Team Champion in November and challenged for the World Heavyweight Championship. Nick Wayne walked into the year as the Ring of Honor World Television Champion. Sami Zayn became World Champion. Our runner-up is Maya World. World became a TBS Champion in July. Runner-up: Maya World.";

test("«World Champion» is not a mention of Maya World (#1981)", () => {
  assert.deepEqual(mainWrestlerMissing("بينتا ونيك واين يفوزون بجائزة نجم العام.", awards, names), []);
});

test("a story really about Maya World still needs her name (#1981)", () => {
  const source = "Maya World won the TBS Championship. Maya World said she was proud. Fans cheered as Maya World celebrated. Later Maya World thanked her coach and her family for the support she received during a long and hard year.";
  assert.deepEqual(mainWrestlerMissing("هيكارو شيدا تفوز ببطولة TBS.", source, names), ["Maya World"]);
  assert.deepEqual(mainWrestlerMissing("مايا وورلد تفوز ببطولة TBS.", source, names), []);
});

test("a long awards page gives the writer every winner first (#1981)", async () => {
  const { awardWinners } = await import("../scripts/fightful-watcher.ts");
  const page = "<h2>Breakout Star of the Year: Penta (tie)</h2><p>Long text.</p><h2>Match of the Year: Will Ospreay vs. Kenny Omega</h2><p>Text.</p><h2 class=\"x\">Wrestler of the Year: <b>Will Ospreay</b></h2><h2>Recommended</h2>";
  const line = awardWinners(page);
  assert.match(line, /Penta \(tie\); Match of the Year: Will Ospreay vs\. Kenny Omega; Wrestler of the Year: Will Ospreay\.\n$/);
  assert.doesNotMatch(line, /Recommended/);
  assert.equal(awardWinners("<h2>Match of the Year: A vs. B</h2><p>An ordinary story.</p>"), "");
});

test("the writer is told to give each award to its own winner (#1983)", async () => {
  const { awardWinners, awardsRule } = await import("../scripts/fightful-watcher.ts");
  const line = awardWinners("<h2>Finisher of the Year: Pac's Black Arrow (tie)</h2><h2>Finisher of the Year: Bronson Reed's Tsunami (tie)</h2><h2>Wrestler of the Year: Will Ospreay</h2>");
  assert.match(awardsRule(line + "December is drawing to a close"), /كل جائزة/);
  assert.equal(awardsRule("An ordinary story."), "");
});
