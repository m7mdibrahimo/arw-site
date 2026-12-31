// INCIDENTS #2009 — "a good worker" reached a headline as «العامل الجيد».
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { lessonsForSource } from "../scripts/editorial";

test("a worker in wrestling is a wrestler who reads the crowd, never «عامل»", () => {
  assert.equal(applyCorrections("الفرق بين المصارع والعامل الجيد"), "الفرق بين المصارع الجيد والمصارع القادر على التكيف مع الجمهور");
  assert.equal(applyCorrections("الشغف بأن يكون المصارع عاملا بارعا قد تراجع"), "الشغف بأن يكون المصارع قادرا على التكيف مع الجمهور قد تراجع");
  assert.equal(applyCorrections("كان الجمهور عاملا جيدا في نجاح العرض"), "كان الجمهور عاملا جيدا في نجاح العرض");
  assert.match(lessonsForSource("The difference between a good wrestler and a good worker is that workers can adapt."), /قيادة النزال/);
});
