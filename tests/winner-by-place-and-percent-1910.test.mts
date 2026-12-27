// INCIDENTS #1910: Girl Fight lost three winner lines, a headline's figure was not in the story, and a writer's line was told as the guest's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { restoreWinnerLines } from "../scripts/fightful-watcher.ts";
import { applyCorrections, experienceNotSaid, headlinePercentInBody } from "../scripts/news-qa.ts";

const NAMES = { "Nyla Rose": "نايلا روز", "Emily Jaye": "إيميلي جاي" };
const SRC = [
  "HCW Women’s Heritage Championship: Ashlyn Alexander (c) def. Leela Hall to retain the title.",
  "WNRN Internet Championship: Nyla Rose (c) def. Emily Jaye to retain the title.",
  "Fatal Four-Way: VertVixen def. Karter Cauffman, Camryn Avery and Rory Shield",
];
const body = (a: string, b: string, c: string) => `**المواجهة الأولى: بطولة**\n\nفازت البطلة أشلين ألكسندر على ليلا هال لتحتفظ باللقب.${a}\n\n**المواجهة الثانية: بطولة**\n\nفازت البطلة نايلا روز على إيميلي جاي لتحتفظ باللقب.${b}\n\n**المواجهة الثالثة: نزال رباعي**\n\nفازت فيرتفيكسن على كارتر كوفمان وكامري أوري وروري شيلد.${c}`;
const W = (n: string) => `\n\n🏆 **الفائزة:** ${n}`;

test("winners the glossary does not know get their line by the match's place", () => {
  assert.equal(restoreWinnerLines(SRC.join("\n"), body("", "", ""), NAMES, []), body(W("أشلين ألكسندر"), W("نايلا روز"), W("فيرتفيكسن")));
});

test("no line by place when the counts or the order disagree, or the source's winner is a known name", () => {
  assert.equal(restoreWinnerLines(SRC.slice(0, 2).join("\n"), body("", "", ""), NAMES, []), body("", W("نايلا روز"), ""));
  assert.equal(restoreWinnerLines([SRC[1], SRC[0], SRC[2]].join("\n"), body("", "", ""), NAMES, []), body("", W("نايلا روز"), ""));
  assert.equal(restoreWinnerLines(SRC.join("\n"), body("", "", ""), { ...NAMES, "Ashlyn Alexander": "آشلين أليكساندر" }, []), body("", W("نايلا روز"), W("فيرتفيكسن")));
});

test("the headline's percentage is in the story", () => {
  const t = "مايكل كول: 80 إلى 90 بالمئة من أفضل تعليقاتي كانت عفوية", b = "وكشف كول أن أغلب تعليقاته البارزة تأتي بشكل عفوي.";
  assert.equal(headlinePercentInBody(t, b, "“80 to 90% of my best calls"), "وكشف كول أن 80 إلى 90 بالمئة من تعليقاته البارزة تأتي بشكل عفوي.");
  assert.equal(headlinePercentInBody(t, b, "most of my best calls"), b);
  const fans = "وكشف كول أن أغلب الجماهير أحبت التعليق.";
  assert.equal(headlinePercentInBody(t, fans, "80 to 90%"), fans);
  assert.equal(headlinePercentInBody("مايكل كول يتحدث", b, "80 to 90%"), b);
  assert.equal(headlinePercentInBody(t, b + " ومعظم النجوم.", "80 to 90%"), b + " ومعظم النجوم.");
});

test("the writer's closing line is not the guest's", () => {
  const s = "ظهرت تلك العلاقات في أحداث سابقة، حيث أكد كول أن خبرته الطويلة تجعله لا يتردد في التفاعل بصدق.";
  assert.equal(experienceNotSaid(s, "After nearly three decades, he’s not afraid. Felix Upton has over 15 years of experience in media."), "ظهرت تلك العلاقات في أحداث سابقة.");
  assert.equal(experienceNotSaid(s, "My experience lets me react honestly"), s);
});

test("wording", () => {
  assert.equal(applyCorrections("نزال ثلاثي تصفياتي"), "نزال ثلاثي تأهيلي");
  assert.equal(applyCorrections("بل مع من تعني له شيئا في مسيرته"), "بل مع من يعنون له الكثير في مسيرته");
});
