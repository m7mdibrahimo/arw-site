import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, checkArticle, titleVagueTopic } from "../scripts/news-qa.ts";

// INCIDENTS #1612: خبر توني خان «الامر/اقامة/اقصائية» وخبر إيثان بايج «يصعب تعليمهم» وعنوانه «ردود الفعل في الكواليس على …».
test("dropped hamzas in الأمر/إقامة/إقصائية are corrected", () => {
  assert.equal(applyCorrections("تجعل هذا الامر ممكنا"), "تجعل هذا الأمر ممكنا");
  assert.equal(applyCorrections("لم يسبق له اقامة بطولة"), "لم يسبق له إقامة بطولة");
  assert.equal(applyCorrections("عدة بطولات اقصائية سابقة"), "عدة بطولات إقصائية سابقة");
  assert.equal(applyCorrections("نظام اقصائي"), "نظام إقصائي");
  assert.equal(applyCorrections("الامريكية"), "الامريكية"); // only the whole word
  assert.equal(applyCorrections("كاريزما وحضور يصعب تعليمهم"), "كاريزما وحضور يصعب تعلمها");
});

test("the three dropped hamzas of the Tony Khan story block it", () => {
  const body = "قال خان إن الفرق تجعل هذا الامر ممكنا. ولم يسبق للاتحاد اقامة بطولة بهذا النظام، لكنه نظم بطولات اقصائية سابقة لتتويج الأبطال في عدة مناسبات خلال السنوات الماضية.";
  const issues = checkArticle("توني خان يتحدث عن إمكانية إقامة بطولة للفرق في AEW", body);
  assert.ok(issues.some((i: any) => i.code === "hamza_dropped"));
});

test("a «Backstage Reaction To …» headline that never says the reaction is vague", () => {
  assert.ok(titleVagueTopic("ردود الفعل في الكواليس على صعود إيثان بايج في WWE"));
  assert.ok(titleVagueTopic("رد الفعل الداخلي بخصوص المسيرة الحالية لفريق لوس بيروس ديل مال في AAA وعرض WWE NXT"));
  assert.equal(titleVagueTopic("إيثان بايج يحظى بإشادة واسعة في كواليس WWE مع صعوده السريع"), null);
  assert.equal(titleVagueTopic("رد فعل سي ام بانك على فوز رومان رينز"), null);
});

test("no published headline is a bare backstage-reaction topic any more", () => {
  const bad: string[] = [];
  for (const f of fs.readdirSync("content/news")) {
    if (!f.endsWith(".md")) continue;
    const t = (fs.readFileSync("content/news/" + f, "utf8").match(/^title: *"?([^"\n]+)/m) || [])[1] || "";
    if (/^(?:رد|ردود)\s+(?:ال)?فعل\s/.test(t) && titleVagueTopic(t)) bad.push(t);
  }
  assert.deepEqual(bad, []);
});
