// INCIDENTS #1878: «تسبب بليك مونرو في تشتيت…، وقام مونرو بمهاجمة» — a woman written as a man in the SmackDown report.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, feminineVerbBeforeWoman, mascVerbBeforeWoman } from "../scripts/news-qa.ts";

test("a past verb before a woman's name takes its feminine form", () => {
  assert.ok(autoFix("هزمت تيفاني ستراتون بايج بعد أن تسبب بليك مونرو في تشتيت انتباه بايج، وقام مونرو بمهاجمة بايج بعد النزال.").includes("تسببت بليك مونرو في تشتيت انتباه بايج، وقامت مونرو بمهاجمة"));
  assert.equal(feminineVerbBeforeWoman("فاز زاريا وليزي رين على فريق فايتال إنفلوينس."), "فازت زاريا وليزي رين على فريق فايتال إنفلوينس.");
  assert.ok(mascVerbBeforeWoman("ثم يعود بليك مونرو إلى الحلبة"));
});

test("men, objects and right forms stay as they are", () => {
  for (const s of ["فاز كودي رودز على بارون كوربين.", "هزم ليف مورغان ودومينيك", "عادت بليك مونرو إلى الحلبة.", "عاد بايج إلى الحلبة بعد إصابة آدم بايج.", "تحدث فين بالور عن جوليا.", "كانت تخشى أن تسبب ريا ريبلي إصابة لها."])
    assert.equal(feminineVerbBeforeWoman(s), s);
});

test("the report's wrong words are corrected", () => {
  assert.equal(applyCorrections("ظهرت غيليا والرجل الزنجبيلي، وفتح كيوكي هدينته"), "ظهرت جوليا ورجل خبز الزنجبيل، وفتح كيوكي هديته");
  assert.equal(applyCorrections("المشاركة في فقرة يتضمنها ضرب شخص"), "المشاركة في فقرة تتضمن ضرب شخص");
  assert.equal(applyCorrections("إريك وإيفار، في ظل حملة فريق إم إف تي المكون من تاما تونغا وتونغا لوا للألقاب حاليا."), "إريك وإيفار، بينما يحمل الألقاب حاليا فريق إم إف تي المكون من تاما تونغا وتونغا لوا.");
  assert.equal(applyCorrections("كودي رودز يواجه بارون كوربين والدفاع عن بطولة الولايات المتحدة"), "كودي رودز يواجه بارون كوربين ونزالات على بطولة الولايات المتحدة");
});
