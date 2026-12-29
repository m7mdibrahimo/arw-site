import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesLeftOut } from "../scripts/fightful-watcher.ts";

const names = { "Jey Uso": "جاي أوسو", "Jimmy Uso": "جيمي أوسو", "Solo Sikoa": "سولو سيكوا", "Sol Ruca": "سول روكا", "Bayley": "بايلي" };
const main = "The winners of the 6-Man Tag Team Match due to a disqualification, The Bloodline (“Main Event” Jey Uso, “Big Jim” Jimmy Uso and Solo Sikoa)!";
const src = `Ruca hits her with a Sol Snatcher for the win. Loading X post… The winner of the Singles Match, Sol Ruca! Adam Pearce then sees Jaida Parker. Hayes interferes to cause a disqualification. Loading X post… ${main} After the match, Jacob Fatu returns.`;

test("a match Ringside announces as «The winners of the … Match, …!» and the report leaves out is found (#1940)", () => {
  const out = matchesLeftOut(src, "🏆 **الفائزة:** سول روكا", names);
  assert.equal(out.length, 1);
  assert.match(out[0], /6-Man Tag Team Match due to a disqualification/);
});

test("a report with every announced winner passes, one name of the team is enough (#1940)", () => {
  assert.deepEqual(matchesLeftOut(src, "🏆 **الفائزة:** سول روكا\n🏆 **الفائزون:** ذا بلودلاين (سولو سيكوا والأخوان أوسو)", names), []);
});
