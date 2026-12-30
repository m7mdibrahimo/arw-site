// INCIDENTS #1975 — «those two failed trigonometry», said of two wrestlers, published as «الفريقان فشلا».
import test from "node:test";
import assert from "node:assert/strict";
import { twoPeopleNotTeams } from "../scripts/news-qa";

const src = "Fletcher and MJF were on a ladder. Yeah, those two failed trigonometry. There wasn't enough space.";
test("two wrestlers are not two teams", () => {
  assert.equal(twoPeopleNotTeams("فالفريقان فشلا في حساب المساحة", src), "فالثنائي فشل في حساب المساحة");
  assert.equal(twoPeopleNotTeams("والفريقان يحاولان الفوز", src), "والثنائي يحاول الفوز");
  assert.equal(twoPeopleNotTeams("لم تكن المساحة كافية للفريقين.", src), "لم تكن المساحة كافية للثنائي.");
});
test("real teams, and a source that never says «two», stay", () => {
  const t = "الفريقان فشلا في الفوز";
  assert.equal(twoPeopleNotTeams(t, "Those two teams failed to win."), t);
  assert.equal(twoPeopleNotTeams(t, "FTR and The Young Bucks failed to win the tag titles; both lost."), t);
  assert.equal(twoPeopleNotTeams(t, "They failed to win."), t);
});
