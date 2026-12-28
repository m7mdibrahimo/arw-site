// INCIDENTS #1916: names missing from the glossary broke the TNA iMPACT results, and «ب«كرايباك»» lost Ryback's story.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, autoFix, checkArticle, fixJoinedListedNames, RETRYABLE_QA_CODES } from "../scripts/news-qa.ts";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));

test("two listed wrestlers written back to back get their «و»", () => {
  const src = "Home Town Man, Dutch, Heather Reckless, Frankie Kazarian, Alisha Edwards, & Ricky Sosa defeated Eddie Edwards";
  const out = fixJoinedListedNames(applyCorrections("فاز هوم تاون مان ودوتش وهايزر ريكلس فرانكي كازاريان وأليشا إدواردز"), src, names);
  assert.equal(out, "فاز هوم تاون مان وداتش وهيذر ريكليس وفرانكي كازاريان وأليشا إدواردز");
});

test("the misspelled names are corrected", () => {
  assert.equal(applyCorrections("نتائج عرض TNA iMPACT: حلقة خاصة بأجواء عيد الميلاد"), "نتائج عرض TNA iMPACT: عرض خاص بأجواء عيد الميلاد");
  assert.equal(applyCorrections("بوكر تي وسكوتر ستينر ضد جيم ستورم"), "بوكر تي وسكوت ستاينر ضد جيمس ستورم");
});

test("a short quote glued to its preposition is joined, a long one is still refused", () => {
  for (const [s, want] of [
    ["ووصف أوجا المصارع السابق ب«كرايباك» في الفيديو.", "السابق بكرايباك في"],
    ["كان سيشعر ب\"الصدمة\" من القرار.", "سيشعر بالصدمة من"],
    ["وجه رسالة ل«الجماهير» بعد العرض.", "رسالة للجماهير بعد"],
  ]) {
    const out = autoFix(s);
    assert.ok(out.includes(want), out);
    assert.equal(autoFix(out), out);
    assert.ok(!checkArticle("خبر عن مصارع", out).some(i => i.code === "glued_prefix_quote"));
  }
  assert.ok(checkArticle("خبر عن مصارع", autoFix("وصفه ب«أسوأ مصارع شاهده في حياته» أمس.")).some(i => i.code === "glued_prefix_quote"));
  assert.ok(RETRYABLE_QA_CODES.includes("glued_prefix_quote"));
});
