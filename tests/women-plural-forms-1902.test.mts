// INCIDENTS #1902: «يتخلن عن» in a headline, and men's pronouns for Liv Morgan and Raquel Rodriguez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { womenPluralForms } from "../scripts/news-qa.ts";

test("the women's plural keeps its ي, and their verb is feminine", () => {
  assert.equal(womenPluralForms("ليف مورغان وراكيل رودريغيز يتخلن عن روكسان بيريز"), "ليف مورغان وراكيل رودريغيز يتخلين عن روكسان بيريز");
  assert.equal(womenPluralForms("بعدما تخلى عنها زميلاتها"), "بعدما تخلت عنها زميلاتها");
});

test("a sentence about two women stays feminine to its end", () => {
  assert.equal(womenPluralForms("غادرن متوجهتين نحو الكواليس بمفردهم بعد خسارتهم، تاركتين بيريز خلفهم. واحتفل الأبطال بفوزهم."),
    "غادرن متوجهات نحو الكواليس بمفردهن بعد خسارتهن، تاركات بيريز خلفهن. واحتفل الأبطال بفوزهم.");
});

test("correct sentences are left alone", () => {
  for (const s of ["يتخلين عن اللقب", "تخلى عنه زملاؤه", "غادر الأبطال بمفردهم بعد خسارتهم", "يسعون إلى اللقب"]) assert.equal(womenPluralForms(s), s);
});
