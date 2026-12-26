// INCIDENTS #1885: «لكونهم يؤديان» — the pronoun was made plural and its verb stayed dual, so the story was refused in every try.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, pluralVerbAfterTheirs, presentDualVerb } from "../scripts/news-qa.ts";

test("the verb after a plural pronoun is plural, whatever its root", () => {
  const out = autoFix("لم يواجه ام جيه اف أوكادا حتى الآن نظرا لكونهما يؤديان الشخصيات الشريرة.");
  assert.ok(out.includes("لكونهم يؤدون الشخصيات"), out);
  assert.equal(presentDualVerb(out), null);
  assert.equal(pluralVerbAfterTheirs("لأنهم يستمتعان بالعمل، وأنهم سيشكلان فريقا"), "لأنهم يستمتعون بالعمل، وأنهم سيشكلون فريقا");
});

test("passive singulars, plurals and things stay as they are", () => {
  for (const s of ["أكد أنهم يستهان بهم.", "أكد أنهم يؤدون عملهم.", "الأمران يؤديان إلى نتيجة واحدة."]) assert.equal(pluralVerbAfterTheirs(s), s);
});

test("«تشارلت معه الفريق» is a typo", () => {
  const r: any = applyCorrections("أنا معجب به، وقد تشارلت معه الفريق نفسه عندما خضنا نزالا معا.");
  assert.ok((typeof r === "string" ? r : r.text).includes("وقد شاركت معه في الفريق نفسه"));
});
