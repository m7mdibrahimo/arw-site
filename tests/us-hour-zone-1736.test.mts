import { test } from "node:test";
import assert from "node:assert/strict";
import { fixEasternTimeAsLocal } from "../scripts/news-qa.ts";

test("an hour «بتوقيت أمريكا» takes the zone the source gives (#1736)", () => {
  const s = "يبدأ العرض التمهيدي في الساعة 6:30 مساء بتوقيت أمريكا، بينما";
  assert.equal(fixEasternTimeAsLocal(s, "The Buy-In begins at 6:30 PM ET"), "يبدأ العرض التمهيدي في الساعة 6:30 مساء بتوقيت شرق أمريكا، بينما");
  assert.equal(fixEasternTimeAsLocal(s, "begins at 6:30 PM PT"), "يبدأ العرض التمهيدي في الساعة 6:30 مساء بتوقيت غرب أمريكا، بينما");
  assert.equal(fixEasternTimeAsLocal(s, "begins at 6:30 PM"), s);
});

test("a date «بتوقيت أمريكا» stays as it is (#1736)", () => {
  const s = "أقيم العرض مساء 23 سبتمبر بتوقيت أمريكا";
  assert.equal(fixEasternTimeAsLocal(s, "The show starts at 8 PM ET"), s);
});
