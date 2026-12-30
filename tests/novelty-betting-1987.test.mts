// INCIDENTS #1987 — a sportsbook's made-up bets on wrestlers were written as news, and a dual repair wrote both names twice.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { isNoveltyBettingStory } from "../scripts/fightful-watcher.ts";
import { applyCorrections } from "../scripts/news-qa.ts";

const ad = "BetOnline.ag has released special betting odds on whether it happens, listing the possibility at +300.";
test("made-up bets on a wrestler are never written", () => {
  for (const t of [
    "Bad Bunny WWE Return Betting Odds Revealed",
    "Vince McMahon WWE Hall of Fame Induction Betting Odds Revealed",
    "2027 WWE Hall of Fame Headliner Betting Odds Revealed",
    "Brock Lesnar WWE Comeback Betting Odds Revealed Following Retirement",
    "Dominik Mysterio Shaving His Mullet or Mustache Becomes Subject of WWE Betting Odds",
  ]) assert.equal(isNoveltyBettingStory(t, ad), true, t);
  // this one's text never says «special betting odds»
  assert.equal(isNoveltyBettingStory("The Rock’s WWE Retirement Becomes Subject of WrestleMania 43 Betting Odds", "BetOnline.ag lists it at +200."), true);
});
test("odds on a real card, and stories that only mention odds, still publish", () => {
  const card = "BetOnline has the closing odds for every match on the show.";
  for (const t of [
    "Final AEW Worlds End 2026 Betting Odds Reveal Favorites for Championship Matches",
    "WWE Survivor Series 2026 Betting Odds Spell Trouble for Roman Reigns & Other WWE Stars",
    "Final Betting Odds for AEW Full Gear 2026 Show Some Champions Facing Tough Odds",
    "Why Betting on WWE Matches Is More Complicated Than Betting on UFC",
  ]) assert.equal(isNoveltyBettingStory(t, card), false, t);
  assert.equal(isNoveltyBettingStory("Bad Bunny Set To Return At WrestleMania", ad), false);
});
test("only automatic runs skip it", () => {
  assert.match(fs.readFileSync("scripts/fightful-watcher.ts", "utf8"), /if \(!options\.manual && !options\.keepUrl && isNoveltyBettingStory\(rawTitle, plainText\)\)/);
});
test("the same two names twice in a sentence become a plural", () => {
  assert.equal(applyCorrections("وذهب أوينز وأوستن إلى دالاس قبل العرض واتفق أوينز وأوستن على إقامة النزال"), "وذهب أوينز وأوستن إلى دالاس قبل العرض واتفقوا على إقامة النزال");
  for (const t of ["ذهب أوينز وأوستن إلى دالاس. واتفق أوينز وأوستن على النزال", "تحدث أوينز وأوستن طويلا واتفق أوينز وزين على النزال"]) assert.equal(applyCorrections(t), t);
});
