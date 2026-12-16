import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, BLOCKING_QA_CODES } from "../scripts/news-qa.ts";

test("a foreign unit, «بالاصفاد الشرطية» and ESPN in Arabic letters are put right (#1726)", () => {
  for (const [bad, good] of [
    ["وبعد نحو 40 minutos، حضرت الشرطة.", "وبعد نحو 40 دقيقة، حضرت الشرطة."],
    ["استمر النزال 5 minutes فقط.", "استمر النزال 5 دقائق فقط."],
    ["استمر النزال 15 minutes فقط.", "استمر النزال 15 دقيقة فقط."],
    ["احتجاز مشجع بالاصفاد الشرطية عقب العرض.", "احتجاز مشجع بالأصفاد عقب العرض."],
    ["إي إس بي إن تأمل في المزيد من التعاونات مع WWE", "شبكة ESPN تأمل في المزيد من التعاونات مع WWE"],
    ["أعلنت شبكة إي إس بي إن الموعد.", "أعلنت شبكة ESPN الموعد."],
    ["أقام اتحاد WWE بطولتي جون سينا الكلاسيكية وعرض Worlds Collide.", "أقام اتحاد WWE بطولة جون سينا الكلاسيكية وعرض Worlds Collide."],
  ]) {
    assert.equal(applyCorrections(bad), good);
    assert.equal(applyCorrections(good), good);
  }
});

test("any other foreign word after a number blocks publishing (#1726)", () => {
  assert.ok(BLOCKING_QA_CODES.includes("lowercase_latin_phrase"));
  const codes = (t: string) => checkArticle("عنوان", t).map(i => i.code);
  assert.ok(codes("حضرت الشرطة بعد 3 semanas، ثم غادرت.").includes("lowercase_latin_phrase"));
  assert.ok(!codes("وصل وزنه إلى 222 lbs قبل النزال.").includes("lowercase_latin_phrase"));
});
