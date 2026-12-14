import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1654: «حزنه لإقرار مورينو» و«منذ انضمامه إلى WWE وسير على خطى».
test("لإقرار → لقرار after sadness, not إقرار بالذنب", () => {
  assert.equal(applyCorrections("الذي أبدى حزنه الشديد لإقرار مورينو، مشجعا"), "الذي أبدى حزنه الشديد لقرار مورينو، مشجعا");
  assert.equal(applyCorrections("أبدى أسفه لإقرار بالذنب"), "أبدى أسفه لإقرار بالذنب");
});
test("منذ انضمامه ... وسير على → وسيره على", () => {
  assert.equal(applyCorrections("نجح كول، منذ انضمامه إلى WWE وسير على خطى الأساطير"), "نجح كول، منذ انضمامه إلى WWE وسيره على خطى الأساطير");
  assert.equal(applyCorrections("منذ انضمامها إلى AEW وسير على نهج"), "منذ انضمامها إلى AEW وسيرها على نهج");
});
test("السن مؤنثة", () => {
  assert.equal(applyCorrections("عدم الاستسلام في هذا السن المبكر."), "عدم الاستسلام في هذه السن المبكرة.");
});
