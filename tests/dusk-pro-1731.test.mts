import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix } from "../scripts/news-qa.ts";
import { applyNamesGlossary } from "../scripts/fightful-watcher.ts";

test("the broken lines of the DUSK Pro results are put right (#1731)", () => {
  assert.equal(applyCorrections("هزم ستيفن برادلي كل من سبنسر سكوت ومايلز ديفيل."), "هزم ستيفن برادلي كلا من سبنسر سكوت ومايلز ديفيل.");
  assert.equal(applyCorrections("هزم كل من كودي رودز وسامي زين خصومهم."), "هزم كل من كودي رودز وسامي زين خصومهم.");
  assert.equal(applyCorrections("هزم الفريق أمام كل من كودي رودز وسامي زين."), "هزم الفريق أمام كل من كودي رودز وسامي زين.");
  assert.equal(applyCorrections("هزم فريق ذا مورال بانك خصومهم ليدفعا بنجاح عن اللقب."), "هزم فريق ذا مورال بانيك خصومهم ليدافعوا بنجاح عن اللقب.");
});

test("a ring name that is a doubled word keeps both halves (#1731)", () => {
  assert.equal(applyNamesGlossary("فازت Chi Chi على خصمتها"), "فازت تشي تشي على خصمتها");
  assert.equal(autoFix("فازت تشي تشي على خصمتها"), "فازت تشي تشي على خصمتها");
});
