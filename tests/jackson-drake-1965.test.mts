// INCIDENTS #1965 — Jackson Drake published as «جاكسون دراغون»; «نزال الرجل الأخير الصامد» gave the story the tag «الرجل» (The Man).
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { titleNamesAsTags, applyNamesGlossary } from "../scripts/fightful-watcher";

test("Jackson Drake has one Arabic name", () => {
  assert.equal(applyCorrections("مايكا لوكوود وجاكسون دراغون"), "مايكا لوكوود وجاكسون دريك");
  assert.match(applyNamesGlossary("فاز Jackson Drake باللقب"), /جاكسون دريك/);
  assert.equal(applyCorrections("دراغون لي"), "دراغون لي");
});
test("«الرجل الأخير الصامد» is a match, not Becky Lynch's nickname", () => {
  const tags = titleNamesAsTags("نتائج عرض WWE NXT: نزال الرجل الأخير الصامد", ["WWE", "WWE NXT"]);
  assert.ok(!tags.includes("الرجل"));
  assert.ok(titleNamesAsTags("مايلز بورن يفوز", ["WWE"]).includes("مايلز بورن"));
});
