import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle, newChampionsCountMismatch, BLOCKING_QA_CODES, RETRYABLE_QA_CODES } from "../scripts/news-qa.ts";

const body = [
  "خاض تشارلز ماسون نزالا أمام البطل جوي سيلفر، وانتهى بفوز تشارلز ماسون وانتزاعه للبطولة.",
  "تواجهت إكسلينا مع البطلة شوتزي بلاك هارت، وانتهى النزال بفوز إكسلينا وتتويجها ببطولة السيدات.",
  "دافع البطل أنجيل جاكيز عن لقبه ونجح في الاحتفاظ بالبطولة.",
  "واجه تي جيه بي البطل ليو راش، وانتهى النزال بفوز تي جيه بي وانتزاعه للبطولة.",
  "تواجه فريق ذا مين إيفنت مع الأبطال فريق ذا هارديز، وانتهى النزال بفوز فريق ذا مين إيفنت وانتزاعهم لألقاب الفرق.",
].join("\n\n");

test("title count of new champions must match the results (HOG Revelations)", () => {
  assert.deepEqual(newChampionsCountMismatch("نتائج عرض HOG Revelations: تتويج ثلاثة أبطال جدد", body)?.body, 4);
  assert.equal(newChampionsCountMismatch("نتائج عرض HOG Revelations: تتويج أربعة أبطال جدد", body), null);
  assert.equal(newChampionsCountMismatch("نتائج عرض HOG Revelations", body), null);
  assert.ok(checkArticle("نتائج عرض HOG Revelations: تتويج ثلاثة أبطال جدد", body).some(i => i.code === "new_champions_count"));
  assert.ok(BLOCKING_QA_CODES.includes("new_champions_count"));
  assert.ok(RETRYABLE_QA_CODES.includes("new_champions_count"));
});
