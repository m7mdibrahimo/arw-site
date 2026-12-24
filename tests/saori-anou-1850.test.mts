import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections } from "../scripts/news-qa.ts";

test("Saori Anou and Aya Sakura have one spelling (#1850)", () => {
  assert.equal(applyCorrections("ناتسوبوي وسآوري أنو"), "ناتسوبوي وساوري أنو");
  assert.equal(applyCorrections("بجانب أيا ساكورا"), "بجانب آيا ساكورا");
  assert.equal(applyCorrections("سآخذ اللقب"), "سآخذ اللقب");
  const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
  assert.equal(names["Saori Anou"], "ساوري أنو");
  assert.equal(names["Aya Sakura"], "آيا ساكورا");
});

test("Jericho's cruise and interest in a free agent (#1850)", () => {
  assert.equal(applyCorrections("ظهورا مفاجئا في رحلة كريس جيريكو بحرية خلال شهر نوفمبر"), "ظهورا مفاجئا في رحلة كريس جيريكو البحرية خلال شهر نوفمبر");
  assert.equal(applyCorrections("اهتمام سابق من توني خان بوضعها كمصارعة بلا عقد، قبل"), "اهتمام سابق من توني خان بها بعد أن أصبحت بلا عقد، قبل");
});
