// INCIDENTS #1582: «كاتلر» (Cutler James = «كتلر جيمس») and «أوزيريس جريفين» reached the site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("Cutler alone and with a joined preposition becomes «كتلر»", () => {
  assert.equal(applyCorrections("مما سمح لكاتلر بتنفيذ حركة"), "مما سمح لكتلر بتنفيذ حركة");
  assert.equal(applyCorrections("فاز كاتلر جيمس"), "فاز كتلر جيمس");
});

test("Osiris Griffin is «أوسيريس جريفين»", () => {
  assert.equal(applyCorrections("ثلاثي أوزيريس جريفين وكتلر جيمس"), "ثلاثي أوسيريس جريفين وكتلر جيمس");
});
