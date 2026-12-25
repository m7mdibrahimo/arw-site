import test from "node:test";
import assert from "node:assert/strict";
import { isEmptyResultsStub } from "../scripts/fightful-watcher.ts";

const intro = `Welcome to Wrestling Inc.'s coverage of "WWE SmackDown" on December 25, 2026, coming to you from the Capital One Arena in Washington, D.C.! The pre-taped show airs at 8 PM ET. Danhausen will face Ricky Saints in a Street Fight. Last Friday night, Charlotte Flair and Tatum Paxley retained the Women's Tag Team Championships when Paxley landed a 450 Splash on Nia Jax for the win. Trick Williams defeated Damian Priest last week.`;

test("INCIDENTS #1876: a pre-taped show's results page waits for its results like a live one", () => {
  assert.ok(isEmptyResultsStub(intro));
  assert.ok(isEmptyResultsStub(intro.replace("'", "’")));
});

test("INCIDENTS #1876: once the results are on the page it is written", () => {
  const results = " Saints pins Danhausen for the win. The winner is Ricky Saints! Paxley gets the pin for the victory. Trick Williams defeats Baron Corbin and retains.";
  assert.ok(!isEmptyResultsStub(intro + results));
  assert.ok(!isEmptyResultsStub("Trick Williams def. Baron Corbin. CM Punk defeated Finn Balor. Giulia beats Charlotte Flair."));
});
