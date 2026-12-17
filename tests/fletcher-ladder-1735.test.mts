import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("the literal translations of the Dynamite and EVOLVE stories are put right (#1735)", () => {
  assert.equal(applyCorrections("وجلب سلة تسلق، ليؤكد"), "وجلب سلما، ليؤكد");
  assert.equal(applyCorrections("ألقى به في منطقة الميقاتي."), "ألقى به في منطقة ضابط الوقت.");
  assert.equal(applyCorrections("بطولة WWE EVOLVE - نزال قواعد متطرفة"), "بطولة WWE EVOLVE - نزال Extreme Rules");
  assert.equal(applyCorrections("لوس أنجلوس، عروض الثورة هنا!"), "لوس أنجلوس، الثورة وصلت!");
  assert.equal(applyCorrections("باسم ليديبرد."), "باسم Ladybird.");
});

test("sound sentences next to them are left alone (#1735)", () => {
  for (const s of ["أخرج سلما من تحت الحلبة", "نزال السلالم في عرض Worlds End", "قواعد النزال واضحة"])
    assert.equal(applyCorrections(s), s);
});
