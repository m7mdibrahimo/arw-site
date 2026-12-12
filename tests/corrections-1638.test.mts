import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1638: a podcast or talk show has «حلقات», not «عروض» (style guide §2).
test("podcast episodes are «حلقة», not «عرض»", () => {
  assert.equal(applyCorrections("قال جي بي إل خلال أحد عروض برنامج Something To Wrestle إن"), "قال جي بي إل خلال إحدى حلقات برنامج Something To Wrestle إن");
  assert.equal(applyCorrections("ستايلز خلال أحد عروض بودكاست The AJ Styles Podcast"), "ستايلز خلال إحدى حلقات بودكاست The AJ Styles Podcast");
  assert.equal(applyCorrections("وفي تصريحاته عبر أحدث عروض برنامجه Protolog"), "وفي تصريحاته عبر أحدث حلقات برنامجه Protolog");
  assert.equal(applyCorrections("في عرض من برنامج Self Made Session"), "في حلقة من برنامج Self Made Session");
  assert.equal(applyCorrections("في عرض بودكاست Kliq This، تحدث"), "في حلقة من بودكاست Kliq This، تحدث");
  // wrestling shows stay «عرض»
  assert.equal(applyCorrections("خلال أحد عروض WWE SmackDown"), "خلال أحد عروض WWE SmackDown");
  assert.equal(applyCorrections("في عرض AEW Dynamite"), "في عرض AEW Dynamite");
});
