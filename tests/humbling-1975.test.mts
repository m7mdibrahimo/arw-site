// INCIDENTS #1975 — «a very humbling experience» published as «درس متواضع كبير».
import test from "node:test";
import assert from "node:assert/strict";
import { humblingIsNotModest } from "../scripts/news-qa";

const src = "It's a very humbling experience because people are like, 'you're not ready for this.'";
test("a humbling lesson teaches humility", () => {
  assert.equal(humblingIsNotModest("كان بمثابة درس متواضع كبير لزميله", src), "كان بمثابة درس في التواضع لزميله");
  assert.equal(humblingIsNotModest("كان درسا متواضعا له", src), "كان درسا في التواضع له");
  assert.equal(humblingIsNotModest("كانت تجربة متواضعة للغاية.", src), "كانت تجربة تعلم التواضع.");
});
test("a modest man, and other sources, stay", () => {
  assert.equal(humblingIsNotModest("إنه رجل متواضع", src), "إنه رجل متواضع");
  assert.equal(humblingIsNotModest("كانت تجربة متواضعة", "a modest experience"), "كانت تجربة متواضعة");
});
