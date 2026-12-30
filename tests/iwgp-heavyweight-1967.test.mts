// INCIDENTS #1967 — «IWGP Heavyweight Championship» published as the retired «IWGP World Heavyweight» title.
import test from "node:test";
import assert from "node:assert/strict";
import { fixIwgpWorldTitle } from "../scripts/news-qa";
import { applyNamesGlossary } from "../scripts/fightful-watcher";

const src = "Omega challenges Yota Tsuji for the IWGP Heavyweight Championship.";
test("the title keeps the source's name", () => {
  assert.equal(fixIwgpWorldTitle("على بطولة IWGP العالمية للوزن الثقيل.", src), "على بطولة IWGP للوزن الثقيل.");
  assert.equal(fixIwgpWorldTitle("لقب IWGP العالمي للوزن الثقيل", src), "لقب IWGP للوزن الثقيل");
  assert.match(applyNamesGlossary("على IWGP Heavyweight Championship"), /بطولة IWGP للوزن الثقيل/);
});
test("the old World title and other belts stay", () => {
  const t = "بطولة IWGP العالمية للوزن الثقيل";
  assert.equal(fixIwgpWorldTitle(t, "a former IWGP World Heavyweight Champion"), t);
  assert.equal(fixIwgpWorldTitle(t, src + " He held the IWGP World Heavyweight title."), t);
  assert.equal(fixIwgpWorldTitle("بطولة AEW العالمية", src), "بطولة AEW العالمية");
  assert.equal(fixIwgpWorldTitle(t, "IWGP Junior Heavyweight Championship"), t);
});
