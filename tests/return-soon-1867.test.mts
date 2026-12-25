import { test } from "node:test";
import assert from "node:assert/strict";
import { returnSoonNotInSource, applyCorrections } from "../scripts/news-qa.ts";

const source = "I'm good, and I'll be back when I'm back. The medical team is not clearing me.";

test("«قريبا» is dropped when the source gives no time (#1867)", () => {
  assert.equal(returnSoonNotInSource("يشعر بحالة جيدة وسيعود إلى الحلبة قريبا.", source), "يشعر بحالة جيدة وسيعود إلى الحلبة.");
  assert.equal(returnSoonNotInSource("ستعود قريبا جدا", source), "ستعود");
});

test("«قريبا» stays when the source says so, or when it is only a hope (#1867)", () => {
  assert.equal(returnSoonNotInSource("سيعود إلى الحلبة قريبا", "He will be back soon."), "سيعود إلى الحلبة قريبا");
  assert.equal(returnSoonNotInSource("سيعود إلى الحلبة قريبا", "He is close to a return."), "سيعود إلى الحلبة قريبا");
  assert.equal(returnSoonNotInSource("يأمل أن يعود قريبا", source), "يأمل أن يعود قريبا");
  assert.equal(returnSoonNotInSource("سيعود إلى الحلبة. قريبا يبدأ العرض", source), "سيعود إلى الحلبة. قريبا يبدأ العرض");
});

test("the triceps takes the article (#1867)", () => {
  assert.equal(applyCorrections("سلامة عضلة ثلاثية الرؤوس"), "سلامة العضلة ثلاثية الرؤوس");
  assert.equal(applyCorrections("تمزق في العضلة ثلاثية الرؤوس"), "تمزق في العضلة ثلاثية الرؤوس");
});
