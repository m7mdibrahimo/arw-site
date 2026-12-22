import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, dropInlineWinner, titleVagueTopic } from "../scripts/news-qa.ts";

test("MJF's name glued to «و» is split (#1814)", () => {
  assert.equal(applyCorrections("يشيد باتحاد AEW وامجيه اف عبر برنامجه"), "يشيد باتحاد AEW وام جيه اف عبر برنامجه");
  assert.equal(applyCorrections("رد امجيه اف سريعا"), "رد ام جيه اف سريعا");
  for (const t of ["فاز ام جيه اف على كايل فليتشر", "كايل فليتشر وام جيه اف"]) assert.equal(applyCorrections(t), t);
});

test("a winner line inside a news paragraph goes, a results report keeps its own (#1814)", () => {
  assert.equal(dropInlineWinner("للمرة الرابعة في مسيرته. 🏆 الفائز: ام جيه اف. وكشف ماك أفي"), "للمرة الرابعة في مسيرته. وكشف ماك أفي");
  assert.equal(dropInlineWinner("في مسيرته. 🏆 **الفائز:** ام جيه اف"), "في مسيرته.");
  for (const t of ["واجه A المصارع B.\n\n🏆 **الفائز:** ام جيه اف", "🏆 **الفائز:** A\n\nانتهى النزال. 🏆 الفائز: B."]) assert.equal(dropInlineWinner(t), t);
});

test("a headline that ends in «والأخير يرد» never says the answer (#1814)", () => {
  assert.ok(titleVagueTopic("بات ماك أفي يشيد باتحاد AEW وام جيه اف عبر برنامجه، والأخير يرد"));
  for (const t of ["بات ماك أفي يقلق على ام جيه اف بعد نزال السلالم في Worlds End، وبطل AEW يطمئنه", "كودي رودز ينتقد سي ام بانك، والأخير يرد: لا يهمني رأيه"]) assert.equal(titleVagueTopic(t), null, t);
});
