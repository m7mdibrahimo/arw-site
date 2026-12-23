import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, twoOfThreeFalls } from "../scripts/news-qa.ts";

test("a 2/3 Falls Match is not a three-round bout (#1827)", () => {
  const src = "2/3 Falls Match: Hechicero & Ángel de Oro def. Sky Team.";
  const fixed = "نزال بنظام 2 من 3 سقطات**";
  for (const t of ["نزال من ثلاث جولات**", "نزال بنظام الأفضل من ثلاث جولات**", fixed]) assert.equal(twoOfThreeFalls(t, src), fixed);
  assert.equal(twoOfThreeFalls("نزال سداسي بنظام أفضل من ثلاث جولات", src), "نزال سداسي بنظام 2 من 3 سقطات");
  assert.equal(twoOfThreeFalls("نزال فرق من ثلاث جولات", src), "نزال فرق بنظام 2 من 3 سقطات");
  assert.equal(twoOfThreeFalls("نزال فرق (2 من 3 جولات)", src), "نزال فرق (2 من 3 سقطات)");
  assert.equal(twoOfThreeFalls("نزال من ثلاث جولات", "a three-round bout"), "نزال من ثلاث جولات");
});

test("the CMLL channel's membership tier (#1827)", () => {
  assert.equal(applyCorrections("وبث عبر قناة CMLL المكسيكي على منصة يوتيوب للمنتسبين."), "وبث عبر قناة CMLL على يوتيوب للمشتركين في عضوية القناة.");
});
