// INCIDENTS #1808: Fightful's evergreen roster page was rewritten by Gemini six
// times because its title is plural and names the brands after «Rosters».
import test from "node:test";
import assert from "node:assert/strict";
import { isRosterReferencePage } from "../scripts/fightful-watcher.ts";

test("evergreen roster pages are never sent to be written", () => {
  for (const t of [
    "Full WWE Rosters For Raw, Smackdown, & Free Agents",
    "Full WWE Rosters For Raw, Smackdown, &#038; Free Agents",
    "Full WWE NXT Roster",
    "Full AEW Roster",
    "Full TNA Wrestling Roster",
    "AAA Roster",
  ]) assert.equal(isRosterReferencePage(t), true, t);
});

test("real news that mentions a roster still publishes", () => {
  for (const t of [
    "Parker Boudreaux Officially Joins GLEAT Roster",
    "MLW Planning A Roster Refresh",
    "Tay Melo Removed From AEW Roster Page",
    "Ilja Dragunov Thinks He Sticks Out From The Rest Of AEW Roster",
    "Paige Moved To WWE SmackDown Roster From Free Agency",
    "Full Roster For The AEW Casino Battle Royal Revealed",
    "Updated WWE Roster For Raw Loses Three Names",
  ]) assert.equal(isRosterReferencePage(t), false, t);
});
