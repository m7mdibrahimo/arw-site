import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("the broken words of the MJF, Triple H and SmackDown stories are put right (#1732)", () => {
  assert.equal(applyCorrections("عاد ليطرح شرطا آخرا، حيث سأل"), "عاد ليطرح شرطا آخر، حيث سأل");
  assert.equal(applyCorrections("تدخل رجال الأمن لابعادهم عن الحلبة"), "تدخل رجال الأمن لإبعادهم عن الحلبة");
  assert.equal(applyCorrections("اختلاف شخصيتهم ينعكس على الإدارة"), "اختلاف شخصياتهم ينعكس على الإدارة");
  assert.equal(applyCorrections("عقب مشاجرة كواليس العرض"), "عقب مشاجرة في كواليس العرض");
  assert.equal(applyCorrections("وستدافع شارلوت فلير وتايتوم باكسلي عن لقبهم أمام"), "وستدافع شارلوت فلير وتايتوم باكسلي عن لقبهن أمام");
});

test("sound sentences next to them are left alone (#1732)", () => {
  for (const s of ["أشكركم أولا وآخرا على الدعم", "عقب مشاجرة في كواليس العرض", "وسيدافع كودي رودز وسامي زين عن لقبهم أمام"])
    assert.equal(applyCorrections(s), s);
});
