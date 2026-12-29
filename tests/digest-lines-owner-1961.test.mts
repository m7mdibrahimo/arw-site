// INCIDENTS #1961 — a «Fight Size» digest gave WWE's Top 10 clip to the show and Fightful's birthday wishes to «الوسط».
import test from "node:test";
import assert from "node:assert/strict";
import { digestLinesOwner } from "../scripts/news-qa";
import { reviewPrompt } from "../scripts/second-look";

const SRC = "Here is your fight size update. Top 10 Raw moments: WWE Top 10, Dec. 28, 2026. Happy birthday, Justin Roberts!";
test("the Top 10 is a clip WWE posted", () => {
  assert.equal(digestLinesOwner("كما شهد العرض الأخير من WWE RAW إطلاق قائمة WWE لأفضل 10 لحظات في عرض 28 ديسمبر 2026.", SRC),
    "كما نشر اتحاد WWE مقطعا لأفضل 10 لحظات من عرض WWE RAW الذي أقيم يوم 28 ديسمبر 2026.");
});
test("the birthday wish is Fightful's own", () => {
  assert.equal(digestLinesOwner("بينما احتفل الوسط بذكرى ميلاد جاستن روبرتس.", SRC), "بينما نشر موقع Fightful تهنئة بعيد ميلاد جاستن روبرتس.");
});
test("a real celebration, or a source without these lines, stays", () => {
  const t = "احتفل عالم المصارعة بعيد ميلاد ستينغ.";
  assert.equal(digestLinesOwner(t, "Fightful: fans celebrated. Happy birthday, Sting!"), t);
  assert.equal(digestLinesOwner(t, "Sting turned 67."), t);
  const own = "احتفل جاستن روبرتس بعيد ميلاده.";
  assert.equal(digestLinesOwner(own, SRC), own);
});
test("the second look checks which show «العرض» means", () => {
  assert.match(reviewPrompt("", "", { title: "", text: "" }, ""), /من غير اسم بيرجع لآخر عرض/);
});
