// INCIDENTS #1964 — "2-out-of-3 Falls" published as «نزال السقطتين من ثلاث», and a team's title written as extra members.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("two out of three falls is always «بنظام الأفضل من ثلاث جولات»", () => {
  assert.equal(applyCorrections("في نزال من نوع نزال السقطتين من ثلاث."), "في نزال بنظام الأفضل من ثلاث جولات.");
  assert.equal(applyCorrections("نزال ثنائي من ثلاث جولات على بطولة WWE NXT"), "نزال بنظام الأفضل من ثلاث جولات على بطولة WWE NXT");
  assert.equal(applyCorrections("في نزال من نوع ثنائي من ثلاث جولات."), "في نزال بنظام الأفضل من ثلاث جولات.");
  assert.equal(applyCorrections("نزال سقطتين من أصل ثلاث سقطات"), "نزال بنظام الأفضل من ثلاث جولات");
  assert.equal(applyCorrections("كيلاني جوردان بنظام المواجهة من أصل ثلاث جولات الأسبوع القادم"), "كيلاني جوردان بنظام الأفضل من ثلاث جولات الأسبوع القادم");
});
test("the title belongs to the team, not to extra members", () => {
  assert.equal(applyCorrections("المكون من نوام دار وروميو مورينو وحاملي لقب NXT للفرق، على جائزة"), "المكون من نوام دار وروميو مورينو، حامل لقب NXT للفرق، على جائزة");
});
test("sound sentences stay as they are", () => {
  for (const ok of ["نزال ثنائي ضد فريق آخر", "نزال بنظام الأفضل من ثلاث جولات", "تنفيذها لثلاث سقطات فقط", "المكون من جاكسون دريك وبراد بايلور وحاملي لقب الفرق نوام دار وروميو مورينو.", "نوام دار وروميو مورينو، حامل لقب NXT للفرق،"]) assert.equal(applyCorrections(ok), ok);
});
