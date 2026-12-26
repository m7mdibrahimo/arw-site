// INCIDENTS #1882: the source said the fans turned on Ricky Saints, the body only said «comments».
import { test } from "node:test";
import assert from "node:assert/strict";
import { criticismNotComments } from "../scripts/news-qa.ts";

const body = "وتلقى ريكي سينتس موجة كبيرة من التعليقات من الجماهير عبر الإنترنت عقب انتهاء العرض.";

test("a source that reports criticism makes the wave one of criticism", () => {
  for (const s of ["Ricky Saints Deletes Twitter After Backlash Over Loss to Danhausen", "He caught plenty of heat online over the result"])
    assert.ok(criticismNotComments(body, s).includes("موجة كبيرة من الانتقادات من الجماهير"), s);
});

test("no criticism in the source, or the Backlash show itself, changes nothing", () => {
  for (const s of ["Fans flooded the post with comments", "WWE Backlash 2027 heads to Paris"])
    assert.equal(criticismNotComments(body, s), body, s);
});
