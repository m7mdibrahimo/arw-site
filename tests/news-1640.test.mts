import test from "node:test";
import assert from "node:assert/strict";

// INCIDENTS #1640: «نزال الرويال رمبل» (no alif) and the dual «قبل أن يعتذرا لبعضهم» reached stories.
test("«الرويال رمبل» becomes Royal Rumble and «يعتذرا» is made plural", async () => {
  const { applyCorrections } = await import("../scripts/news-qa");
  assert.equal(applyCorrections("المشاركة في نزال الرويال رمبل للرجال"), "المشاركة في نزال Royal Rumble للرجال");
  assert.equal(applyCorrections("قبل أن يعتذرا لبعضهم لاحقا"), "قبل أن يعتذروا لبعضهم لاحقا");
  assert.equal(applyCorrections("قبل أن يتصالحا"), "قبل أن يتصالحوا");
});
