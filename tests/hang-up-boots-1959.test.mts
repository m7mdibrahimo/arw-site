// INCIDENTS #1959 — «لتعليق حذائه الرياضي» for "hang up his boots", and the dual «أحد الحذاءين» (Shawn Spears story).
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("hanging up the boots is retirement; a real boot stays a boot", () => {
  assert.equal(applyCorrections("قد يكون شون سبيرز يستعد لتعليق حذائه الرياضي نهائيا."), "قد يكون شون سبيرز يستعد للاعتزال نهائيا.");
  assert.equal(applyCorrections("شعرت أن الوقت قد حان لتعليق حذائي."), "شعرت أن الوقت قد حان للاعتزال.");
  assert.equal(applyCorrections("عاد لتعليق حذائه على الحبل."), "عاد لتعليق حذائه على الحبل.");
  assert.equal(applyCorrections("عاد لتعليق حذائه الرياضي على الحبل."), "عاد لتعليق حذائه الرياضي على الحبل.");
});
test("one boot of the pair is written without the dual", () => {
  assert.equal(applyCorrections("ظهر الرقم 10 على أحد الحذاءين، بينما حمل الحذاء الآخر شعاره."), "ظهر الرقم 10 على الحذاء الأول، بينما حمل الحذاء الآخر شعاره.");
});
