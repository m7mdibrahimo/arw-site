// INCIDENTS #1893: one Big Cass interview went out twice («مصحة التعافي» read as a surgery's outcome), and the headline hid Shannon Moore.
import { test } from "node:test";
import assert from "node:assert/strict";
import { newMedicalOutcome } from "../scripts/editorial.ts";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

const vague = (t: string) => checkArticle(t, "تحدث بيج كاس عن شانون مور.", ["WWE"]).some((i) => i.code === "vague_title_subject");

test("rehab for addiction does not overrule a duplicate; recovery from surgery still does", () => {
  const published = { title: "بيج كاس ينسب الفضل إلى شانون مور في إنقاذ حياته خلال معركة إدمانه", body: "نقله إلى مصحة العلاج وساعده على التعافي." };
  assert.equal(newMedicalOutcome({ title: "بيج كاس يكشف أن نجم WWE السابق قاده إلى مصحة التعافي وأنقذ حياته" }, published), null);
  assert.ok(newMedicalOutcome({ title: "جيم روس يتعافى بعد نجاح جراحته الثانية" }, { title: "جيم روس يخضع لجراحة ثانية", body: "دخل المستشفى." }));
});

test("the star in the middle of a headline is named", () => {
  assert.ok(vague("بيج كاس يكشف أن نجم WWE السابق قاده إلى مصحة التعافي وأنقذ حياته"));
  assert.ok(!vague("بيج كاس يكشف أن شانون مور قاده إلى مصحة التعافي وأنقذ حياته"));
  assert.ok(!vague("بيج كاس يكشف أن نجم WWE السابق شانون مور قاده إلى مصحة التعافي"));
  assert.ok(!vague("تقارير تؤكد أن نجم WWE جيه دي ماكدونا سيعود قريبا"));
});

test("«نظرته للحياة», «ذهب»", () => {
  assert.equal(applyCorrections("دور شانون مور في تغيير نظيرته للحياة"), "دور شانون مور في تغيير نظرته للحياة");
  assert.equal(applyCorrections("مور قام بالذهاب إلى شقته"), "مور ذهب إلى شقته");
  assert.equal(applyCorrections("تغلبت على نظيرتها في النزال"), "تغلبت على نظيرتها في النزال");
});
