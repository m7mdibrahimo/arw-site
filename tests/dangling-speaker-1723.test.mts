import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, dropDanglingSpeaker, fixTwoNamesSingularVerb } from "../scripts/news-qa.ts";

test("a second «قالت فلانة» after a finished quote is cut, a real attribution stays (#1723)", () => {
  assert.equal(dropDanglingSpeaker("وقالت: «لا أعرف من فعل ذلك، ولسنا نحن». قالت هارلي كاميرون..\n\nفقرة"), "وقالت: «لا أعرف من فعل ذلك، ولسنا نحن».\n\nفقرة");
  for (const ok of ["«هذا جنون». وقالت هارلي كاميرون: «لا أعرف».", "«هذا جنون»، قالت هارلي كاميرون.", "«هذا جنون». وأضافت أنها لا تعرف من فعل ذلك ولا تهتم بالأمر."]) assert.equal(dropDanglingSpeaker(ok), ok);
});

test("two names open the title: the verb is plural (#1723)", () => {
  assert.equal(fixTwoNamesSingularVerb("هارلي كاميرون وكريس ستاتلاندر تنفي مهاجمة توني ستورم", "وقالت كريس ستاتلاندر"), "هارلي كاميرون وكريس ستاتلاندر ينفين مهاجمة توني ستورم");
  assert.equal(fixTwoNamesSingularVerb("كودي رودز وسامي زين يؤكد غيابه عن العرض", ""), "كودي رودز وسامي زين يؤكدون غيابه عن العرض");
  for (const ok of ["تريك ويليامز ينفي تكهنات معاقبة غونتر", "سول روكا تشيد بالمصارعة بايلي وتؤكد أنها معها", "كودي رودز وسامي زين يعود إلى العرض"]) assert.equal(fixTwoNamesSingularVerb(ok, ""), ok);
});

test("literal translations are corrected (#1723)", () => {
  assert.equal(applyCorrections("عندما تواجهت نظريا مع توني ستورم"), "عندما وقفت وجها لوجه أمام توني ستورم");
  assert.equal(applyCorrections("ولم يخرج WWE خاوي الوفاض"), "ولم يخرج WWE دون جوائز");
});
