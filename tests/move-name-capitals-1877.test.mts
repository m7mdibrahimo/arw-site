import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, checkArticle } from "../scripts/news-qa.ts";

// INCIDENTS #1877: the SmackDown report of 25 December was refused for «حركة rolling senton».
test("a move's name in small letters takes its capitals and no longer stops the report", () => {
  const body = "استغلت تيفاني تشتيت الانتباه لتنفذ حركة rolling senton وحركة PME على بايج وتثبيتها للفوز بالنزال.";
  const fixed = autoFix(body);
  assert.ok(fixed.includes("حركة Rolling Senton وحركة PME على بايج"), fixed);
  assert.ok(checkArticle("نتائج العرض", body).some((i) => i.code === "lowercase_latin_phrase"));
  assert.ok(!checkArticle("نتائج العرض", fixed).some((i) => i.code === "lowercase_latin_phrase"));
  assert.ok(autoFix("فاز بحركة roll-up سريعة في العرض.").includes("بحركة Roll-Up سريعة"));
});

test("only a move's name changes", () => {
  for (const s of ["نفذ حركة CrossRhodes على جارجانو.", "نشر الفيديو على موقع wwe.com الرسمي.", "تحدث عن رياضة sunset flip في العرض."]) assert.equal(autoFix(s), s);
});

test("a non-title match reads «بدون لقب» and Paige is «بايج»", () => {
  assert.equal(applyCorrections("المواجهة الثالثة: نزال غير مباشر على اللقب"), "المواجهة الثالثة: نزال بدون لقب");
  assert.equal(applyCorrections("التقت تيفاني ستراتون مع باكس بايج في مواجهة فردية غير على اللقب، وشهدت"), "التقت تيفاني ستراتون مع بايج في مواجهة فردية بدون لقب، وشهدت");
});

test("War Raiders is always «وار رايدرز»", () => {
  assert.equal(applyCorrections("وفريق واره رايدرز (إريك وإيفار)"), "وفريق وار رايدرز (إريك وإيفار)");
  assert.equal(applyCorrections("فوز وور رايدرز ووار رايدرز"), "فوز وار رايدرز ووار رايدرز");
});
