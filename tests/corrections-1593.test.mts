import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1593: «I've beaten him plenty of times» اتترجمت «ضربته مرات عديدة».
test("beaten him many times = تغلبت عليه", () => {
  assert.equal(applyCorrections("ولدي تاريخ طويل معه وقد ضربته مرات عديدة من قبل."), "ولدي تاريخ طويل معه وقد تغلبت عليه مرات عديدة من قبل.");
  assert.equal(applyCorrections("ضربته مرات كثيرة من قبل."), "تغلبت عليه مرات كثيرة من قبل.");
});
