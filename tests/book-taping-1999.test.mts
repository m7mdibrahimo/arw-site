// INCIDENTS #1999 — «كتاب صدر عام 2019 وضمن مقدمة» and «أحد عروض التسجيل» were published.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("a book «تضمن» its foreword", () => {
  assert.equal(applyCorrections("كتاب سيرة ذاتية صدر عام 2019 وضمن مقدمة منسوبة له"), "كتاب سيرة ذاتية صدر عام 2019 وتضمن مقدمة منسوبة له");
  assert.equal(applyCorrections("تحدث عن الكتاب، وضمن مقابلة جديدة قال"), "تحدث عن الكتاب، وضمن مقابلة جديدة قال");
});

test("a taping is «تسجيل أحد العروض»", () => {
  assert.equal(applyCorrections("حضر إلى أحد عروض التسجيل مستعدا"), "حضر إلى تسجيل أحد العروض مستعدا");
});
