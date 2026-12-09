import test from "node:test";
import assert from "node:assert/strict";
import { checkArticle, applyCorrections, BLOCKING_QA_CODES, RETRYABLE_QA_CODES } from "../scripts/news-qa.ts";

const codes = (t: string, b: string) => checkArticle(t, b).map((i) => i.code);

// «تلميذا لرودس» in the MJF/Cody story with no Dustin in it (INCIDENTS #1587)
test("Cody written «رودس» blocks the story; Dustin keeps «رودس»", () => {
  assert.ok(codes("ام جيه اف ممتن لكودي رودز", "ظهر ام جيه اف تلميذا لرودس قبل أن يهزم كودي رودز في عرض Revolution.").includes("rhodes_spelling"));
  assert.ok(!codes("داستن رودس يعلق", "قال داستن رودس إن شقيقه كودي رودز يستحق البطولة، وأضاف رودس أنه فخور.").includes("rhodes_spelling"));
  assert.ok(BLOCKING_QA_CODES.includes("rhodes_spelling") && RETRYABLE_QA_CODES.includes("rhodes_spelling"));
});

// «المخاطرة التي استمرت عاماما كاملة» in the Heyman story (INCIDENTS #1587)
test("a word with its last syllable typed twice blocks the story", () => {
  assert.ok(codes("بول هايمن يتحدث", "قال هايمن إن المخاطرة التي استمرت عاماما كاملا كانت تستحق العناء.").includes("stuttered_ending"));
  assert.ok(!codes("بول هايمن يتحدث", "قال هايمن إن الجماهير يكونون دائما على حق، وإن ساياكا كورارا موهبة كبيرة.").includes("stuttered_ending"));
  assert.ok(BLOCKING_QA_CODES.includes("stuttered_ending") && RETRYABLE_QA_CODES.includes("stuttered_ending"));
});

test("the round's wrong words are corrected automatically", () => {
  assert.equal(applyCorrections("ممد الاتحاد القصة عاماما كاملا"), "مدد الاتحاد القصة عاما كاملا");
  assert.equal(applyCorrections("من صالة أرينا مكسيكو في مدينة مونتيري"), "من صالة أرينا مونتيري في مدينة مونتيري");
});

test("Junkyard Dog is written «جانكيارد دوج»", () => {
  assert.equal(applyCorrections("موقفا للنجم جونكيارد دوج"), "موقفا للنجم جانكيارد دوج");
});
