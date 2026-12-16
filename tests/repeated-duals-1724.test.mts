import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, fixPeopleDuals, fixPlainDuals, fixTwoNamesSingularVerb } from "../scripts/news-qa.ts";

const duals = (t: string) => checkArticle("عنوان", t).filter(i => i.code.startsWith("dual_"));

test("duals that refused sound stories in every try are reworded (#1724)", () => {
  for (const [bad, good] of [
    ["تقدم اتحاد WWE بطلب لتسجيل علامتين تجاريتين جديدتين، حيث سجل الاتحاد ذلك.", "تقدم اتحاد WWE بطلب لتسجيل علامات تجارية جديدة، حيث سجل الاتحاد ذلك."],
    ["أعلن الاتحاد عن إضافة مواجهتين على الألقاب.", "أعلن الاتحاد عن إضافة أكثر من مواجهة على الألقاب."],
    ["وتتضمن البطاقة الكاملة للعرضين مواجهات حاسمة.", "وتتضمن البطاقة الكاملة للعروض مواجهات حاسمة."],
    ["وبينما غادر النجمان حاملين اللقب الجديد، وجد المشجع نفسه وحيدا.", "وبينما غادر النجوم حاملين اللقب الجديد، وجد المشجع نفسه وحيدا."],
    ["تحدثت النجمتان عن العمل، حيث تسافران معا.", "تحدثت النجمات عن العمل، حيث يسافرن معا."],
  ]) {
    const out = fixPlainDuals(fixPeopleDuals(bad));
    assert.equal(out, good);
    assert.equal(fixPlainDuals(fixPeopleDuals(out)), out);
    assert.ok(applyCorrections(bad).includes(good.slice(0, 20)));
    assert.deepEqual(duals(applyCorrections(bad)), []);
  }
});

test("a dual with a dual word after it stays with the check (#1724)", () => {
  for (const t of ["أضاف الاتحاد مواجهتين حاسمتين للعرض.", "ظهر النجمان الشهيران في العرض."]) {
    assert.equal(fixPlainDuals(fixPeopleDuals(t)), t);
    assert.ok(duals(t).length > 0);
  }
});

test("two names open the title with a dual verb (#1724)", () => {
  assert.equal(fixTwoNamesSingularVerb("هارلي كاميرون وكريس ستاتلاندر تكشفان عن طريقة التعامل مع المعجبين", ""), "هارلي كاميرون وكريس ستاتلاندر يكشفن عن طريقة التعامل مع المعجبين");
  assert.equal(fixTwoNamesSingularVerb("هارلي كاميرون وكريس ستاتلاندر تنفيان مهاجمة توني ستورم", ""), "هارلي كاميرون وكريس ستاتلاندر ينفين مهاجمة توني ستورم");
  assert.equal(fixTwoNamesSingularVerb("كودي رودز وسامي زين يؤكدان الغياب عن العرض", ""), "كودي رودز وسامي زين يؤكدون الغياب عن العرض");
});

test("a dual verb the model broke («تتقاسمآن») never goes live (#1724)", () => {
  assert.equal(fixPeopleDuals("حيث يسافرن معا وتتقاسمآن طريقة التفكير"), "حيث يسافرن معا ويتقاسمن طريقة التفكير");
  assert.ok(duals("كانت النجمات تستخدمآن الأسلوب نفسه في العرض.").length > 0);
});
