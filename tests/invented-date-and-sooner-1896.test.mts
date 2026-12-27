// INCIDENTS #1896: the copy editor added a made-up «21 ديسمبر» match, and «way sooner than everyone thinks» read as a grand return.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, editAddsADate } from "../scripts/editorial.ts";
import { soonerThanThought } from "../scripts/news-qa.ts";

const find = "واستمرت حتى عرض WWE SmackDown في يوم عيد الميلاد، حيث هزم ريكي سينتس في نزال شوارع.";
const added = "واستمرت حتى حلقة عيد الميلاد من عرض WWE SmackDown، حيث هزم ريكي سينتس في نزال شوارع، وصولا إلى نزاله الأخير ضد ريكي سينتس في 21 ديسمبر.";

test("a body edit never adds a date the story doesn't carry", () => {
  const article = { title: "دانهاوزن يحافظ على سجله", body: `بدأت السلسلة في 10 أبريل، ${find}`, tags: ["WWE"] };
  const source = "the Christmas Day edition of SmackDown, where he defeated Ricky Saints. WWE Accidentally Aired Rehearsal Segment on December 21 RAW";
  const { article: out, applied } = applyProofEdits(article, [{ field: "body", find, replace: added, reason: "" }], source);
  assert.equal(applied.length, 0);
  assert.equal(out.body, article.body);
});

test("correcting a date, or repeating one the story has, is still allowed", () => {
  assert.equal(editAddsADate("في 11 أبريل", "في 10 أبريل", "في 11 أبريل"), false);
  assert.equal(editAddsADate("في العرض", "في عرض 25 ديسمبر", "نتائج عرض 25 ديسمبر"), false);
});

test("«way sooner than everyone thinks» is about time", () => {
  const src = "he “will be back way sooner than everyone thinks.”";
  assert.equal(soonerThanThought("سيعود قريبا جدا وبشكل يفوق توقعات الجميع", src), "سيعود أسرع بكثير مما يتوقع الجميع");
  assert.equal(soonerThanThought("سيعود إلى الحلبة بسرعة تفوق تصور الجميع", "back sooner than everyone thinks"), "سيعود إلى الحلبة أسرع مما يتوقع الجميع");
  assert.equal(soonerThanThought("قدم عرضا بشكل يفوق توقعات الجميع", "He exceeded expectations."), "قدم عرضا بشكل يفوق توقعات الجميع");
});
