// INCIDENTS #1918: a commentator's calls told as matches, and «لم يحسم شيء» read as a missing result.
import { test } from "node:test";
import assert from "node:assert/strict";
import { callsAreCommentary, checkArticle } from "../scripts/news-qa.ts";

test("a commentator's greatest calls are his commentary, not matches", () => {
  const src = "Michael Cole Names The Two Greatest Calls Of His Career\n“The two greatest calls of my career were the ‘Heist of the Century’.”";
  assert.equal(callsAreCommentary("مايكل كول يكشف عن أبرز اثنين من النزالات علق عليها طوال مسيرته", src), "مايكل كول يكشف عن أبرز تعليقاته طوال مسيرته");
  assert.equal(callsAreCommentary("مايكل كول يكشف عن أبرز نزالات علق عليها طوال مسيرته", src), "مايكل كول يكشف عن أبرز تعليقاته طوال مسيرته");
  assert.equal(callsAreCommentary("أبرز النزالات في مسيرتي", src), "أبرز التعليقات في مسيرتي");
  assert.equal(callsAreCommentary("ليحدد أهم النزالات التي علقت في ذهنه", src), "ليحدد أهم التعليقات التي علقت في ذهنه");
  assert.equal(callsAreCommentary("أبرز النزالات في مسيرتي", "The best matches of my career."), "أبرز النزالات في مسيرتي");
});

test("«nothing was decided until hours before» is not a missing result", () => {
  const codes = (t: string) => checkArticle(t, "تحدث بيج كاس عن اسمه في اتحاد TNA.").map(i => i.code);
  assert.ok(!codes("بيج كاس عن اسمه في اتحاد TNA: لم يحسم شيء إلا قبل ساعات من العرض").includes("title_no_result"));
  assert.ok(codes("نتائج عرض WWE NXT: لم يتم حسم النزال الرئيسي").includes("title_no_result"));
  assert.ok(codes("نتائج عرض WWE NXT: فوز ولم يتم الإعلان عن نتيجة النزال").includes("title_no_result"));
});
