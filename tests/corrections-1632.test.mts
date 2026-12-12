import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1632: D-Von written two ways in one story, and a broken «wife of the family».
test("D-Von is one word even without Dudley", () => {
  assert.equal(applyCorrections("أوضح دي فون أن فيمي"), "أوضح ديفون أن فيمي");
  assert.equal(applyCorrections("وقال دي فون دادلي"), "وقال ديفون دادلي");
});
test("his wife and family", () => {
  assert.equal(applyCorrections("تواصل مع زوجة العائلة وعائلته وقدم اعتذاره"), "تواصل مع زوجته وعائلته وقدم اعتذاره");
});
