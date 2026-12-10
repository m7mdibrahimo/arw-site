import { test } from "node:test";
import assert from "node:assert/strict";
import { fixWelterweightAsLightweight } from "../scripts/news-qa.ts";

test("Welterweight in the source is never «الوزن الخفيف» (INCIDENTS #1595)", () => {
  const src = "CMLL World Welterweight Championship: Titan (c) def. Yutani";
  assert.equal(fixWelterweightAsLightweight("نزال على بطولة العالم للوزن الخفيف", src), "نزال على بطولة العالم لوزن الويلتر");
  assert.equal(fixWelterweightAsLightweight("بطل الوزن الخفيف تيتان", src), "بطل وزن الويلتر تيتان");
  assert.equal(fixWelterweightAsLightweight("بطولة لوزن الويلتر", src), "بطولة لوزن الويلتر");
  // the source has a real lighter class too → untouched
  assert.equal(fixWelterweightAsLightweight("بطولة IWGP للوزن الخفيف", src + " and IWGP Junior Heavyweight title"), "بطولة IWGP للوزن الخفيف");
  assert.equal(fixWelterweightAsLightweight("بطولة للوزن الخفيف", "Lightweight title"), "بطولة للوزن الخفيف");
  // light heavyweight stays
  assert.equal(fixWelterweightAsLightweight("وزن الثقيل الخفيف", src), "وزن الثقيل الخفيف");
});
