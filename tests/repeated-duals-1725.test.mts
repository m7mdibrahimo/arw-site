import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

test("duals that refused the fans story ten times and the arrest story six times are reworded (#1725)", () => {
  for (const [bad, good] of [
    ["هارلي كاميرون وكريس ستاتلاندر يكشفن كيف تتعاملان مع المعجبين المزعجين", "هارلي كاميرون وكريس ستاتلاندر يكشفن كيف يتعاملن مع المعجبين المزعجين"],
    ["كما أضافت النجمات أنهما تتشاركان طريقة تفكير متطابقة.", "كما أضافت النجمات أنهن يتشاركن طريقة تفكير متطابقة."],
    ["كشف كودي رودز وسامي زين كيف يتعاملان مع الجماهير.", "كشف كودي رودز وسامي زين كيف يتعاملون مع الجماهير."],
    ["وبينما غادر النجوم بلقبهم الجديدين، وجد المشجع نفسه وحيدا.", "وبينما غادر النجوم بلقبهم الجديد، وجد المشجع نفسه وحيدا."],
    ["أوضحت كاميرون أن الجماهير محترمة، معربتان عن تقديرهم لهذا الدعم.", "أوضحت كاميرون أن الجماهير محترمة، مع التعبير عن تقديرهم لهذا الدعم."],
    ["أخذ أحدهم حزام البطولة المزيف بينما أمسك الآخر بقميصه.", "أخذ واحد منهم حزام البطولة المزيف بينما أمسك واحد آخر بقميصه."],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => i.code.startsWith("dual_") || i.code === "one_of_two"), []);
  }
});

test("things that share something stay with the check (#1725)", () => {
  assert.ok(checkArticle("عنوان", applyCorrections("أكد التقرير أن الشركتين تتشاركان الأرباح.")).some(i => i.code.startsWith("dual_")));
});
