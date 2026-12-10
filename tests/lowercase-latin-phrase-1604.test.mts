import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

// INCIDENTS #1604: «لـ lucha libre» وسط جملة عربية، «الاتحدين»، «رونانلز»، «اعتبره الجماهير».
test("lowercase lucha libre, missing alef and wrong spelling are corrected", () => {
  assert.equal(applyCorrections("نسب الفضل في وجود رياضة لـ lucha libre في المكسيك."), "نسب الفضل في وجود رياضة اللوتشا ليبري في المكسيك.");
  assert.equal(applyCorrections("عرض Lucha Libre AAA الكبير."), "عرض Lucha Libre AAA الكبير.");
  assert.equal(applyCorrections("وجود المواهب في كلا الاتحدين."), "وجود المواهب في كلا الاتحادين.");
  assert.equal(applyCorrections("منزل تيري رونانلز في فلوريدا."), "منزل تيري رونلز في فلوريدا.");
  assert.equal(applyCorrections("وهو ما اعتبره الجماهير تقليلا."), "وهو ما اعتبرته الجماهير تقليلا.");
});

test("a lowercase English phrase between Arabic words blocks publishing", () => {
  const body = "قال النجم إن الفريق كان يؤدي فقرة أثناء حركة sunset flip قبل أن يتعرض الجميع للدوس في العرض المحلي.";
  assert.ok(checkArticle("تريبل إتش يكشف مقلبا طريفا", body).some((i) => i.code === "lowercase_latin_phrase"));
  const ok = "قال النجم إن الفريق كان يؤدي فقرة أثناء حركة Sunset Flip قبل أن يتعرض الجميع للدوس، وواجه رومان vs سيث في العرض.";
  assert.ok(!checkArticle("تريبل إتش يكشف مقلبا طريفا", ok).some((i) => i.code === "lowercase_latin_phrase"));
});
