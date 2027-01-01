import test from "node:test";
import assert from "node:assert/strict";
import { countDistinctResults, countResultLines, dropUnfinishedLastMatch, isEmptyResultsStub } from "../scripts/fightful-watcher.ts";

test("INCIDENTS #2020: a one-match report that ends in «Winners: …» is complete", () => {
  const report = "Shafir then locked Adora in an armbar on the football field, forcing her to tap out. Winners: The Death Riders & The Conglomeration (Jon Moxley, Claudio Castagnoli).";
  assert.equal(countResultLines(report), 1);
  assert.equal(countResultLines("Winner: Trick Williams"), 1);
  assert.ok(!isEmptyResultsStub(report, "2027-01-01T03:15:56"));
  assert.ok(isEmptyResultsStub(report, new Date().toISOString()), "a page still being filled in waits");
  assert.ok(isEmptyResultsStub("Jon Moxley vs. Ace Austin. Stay tuned for the winners."));
});

test("INCIDENTS #2020: a last match whose winner is written «Winner: …» is finished", () => {
  const page = "Giulia def. Flair. Singles Match: Punk vs. Balor. The match starts off fast. Punk then hits the GTS. Winner: CM Punk";
  assert.equal(dropUnfinishedLastMatch(page), page);
});

test("INCIDENTS #2020: a finish and its «Winner:» line are one result, so an invented winner is still caught", () => {
  assert.equal(countDistinctResults("Punk hits the GTS for the win. Winner: CM Punk\nGiulia pins Flair for the win. Winner: Giulia"), 2);
  assert.equal(countDistinctResults("Winner: CM Punk\nWinners: The Usos"), 2);
  assert.equal(countDistinctResults("Punk def. Balor."), 1);
});
