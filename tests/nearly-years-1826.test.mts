import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, chopIsNotKnockout, fixMetEachOther, isJunkTag, keepNearlyYears, mournsNotComments } from "../scripts/news-qa.ts";

test("«nearly 13 years» keeps «قرابة» (#1826)", () => {
  const t = "كودي رودز يخوض نزاله الأول في عرض WWE NXT منذ 13 عاما يوم 5 يناير";
  const fixed = "كودي رودز يخوض نزاله الأول في عرض WWE NXT منذ قرابة 13 عاما يوم 5 يناير";
  assert.equal(keepNearlyYears(t, "Cody Rhodes’ First WWE NXT Match in Nearly 13 Years Announced"), fixed);
  assert.equal(keepNearlyYears(fixed, "First Match in Nearly 13 Years"), fixed);
  assert.equal(keepNearlyYears(t, "His first match in 13 years. Nearly 13 years ago he left."), t);
  assert.equal(keepNearlyYears(t, "His first match in nearly 20 years."), t);
});

test("a chop is not a knockout (#1826)", () => {
  const t = "بادر بالهجوم بضربة قاضية وكتف قوية";
  assert.equal(chopIsNotKnockout(t, "with a chop and a shoulder tackle kicking off"), "بادر بالهجوم بضربة على الصدر وكتف قوية");
  assert.equal(chopIsNotKnockout("شملت ضربة قاضية وحركات", "with a sliding lariat"), "شملت ضربة لاريات وحركات");
  assert.equal(chopIsNotKnockout(t, "a chop, then he won by knockout"), t);
  assert.equal(chopIsNotKnockout(t, "a big right hand"), t);
});

test("mourning is «ينعى», a comment stays a comment (#1826)", () => {
  const t = "ذا روك يعلق على وفاة أسطورة هوليوود كلينت إيستوود";
  assert.equal(mournsNotComments(t, "The Rock is mourning the loss of Clint Eastwood"), "ذا روك ينعى أسطورة هوليوود كلينت إيستوود");
  assert.equal(mournsNotComments(t, "He commented on how WWE handled the death"), t);
});

test("two men who met are not «أن يواجهن» (#1826)", () => {
  assert.equal(fixMetEachOther("سبق لكودي رودز وزيلا فاتو أن يواجهن في الحدث الرئيسي", "Rhodes defeated Fatu before helping him"), "سبق أن واجه كودي رودز زيلا فاتو في الحدث الرئيسي");
  assert.equal(fixMetEachOther("سبق للجماهير والنقاد أن يواجهن في", "him"), "سبق للجماهير والنقاد أن يواجهن في");
});

test("corrections and the junk tag of the 29 December card (#1826)", () => {
  assert.equal(applyCorrections("يا له من حياة عظيمة"), "يا لها من حياة عظيمة");
  assert.equal(applyCorrections("يا له من أسبوع"), "يا له من أسبوع");
  assert.equal(applyCorrections("تتصدر المواجهات نزال من نوع الرجل الأخير الصامد"), "يتصدر المواجهات نزال من نوع الرجل الأخير الصامد");
  assert.equal(applyCorrections("حركة سبانيش فاي"), "حركة سبانيش فلاي");
  assert.equal(isJunkTag("الرجل"), true);
  assert.equal(isJunkTag("كيلاني جوردان"), false);
});
