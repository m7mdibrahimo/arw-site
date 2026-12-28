// INCIDENTS #1915: the TNA iMPACT results and the McMahon trademarks story were refused on wordings the bot can repair itself.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, checkArticle, RETRYABLE_QA_CODES } from "../scripts/news-qa.ts";

const fix = (s: string) => applyCorrections(autoFix(applyCorrections(s)));

test("a verbless results opening gets its verb before the check", () => {
  for (const [s, want] of [
    ["عرض اتحاد TNA أحدث عرض من TNA iMPACT يوم 24 ديسمبر. وأقيم العرض عبر شبكة AMC.", "قدم اتحاد TNA أحدث حلقة من TNA iMPACT يوم 24 ديسمبر. وبث العرض عبر شبكة AMC."],
    ["عرض شركة TNA أحدث حلقة من TNA iMPACT أمس.", "قدمت شركة TNA أحدث حلقة من TNA iMPACT أمس."],
  ]) {
    const out = fix(s);
    assert.equal(out, want);
    assert.equal(fix(out), out);
    assert.ok(!checkArticle("نتائج عرض TNA iMPACT", out).some(i => i.code === "verbless_opening"));
  }
  assert.ok(RETRYABLE_QA_CODES.includes("verbless_opening"));
});

test("«عرض» as a noun inside a sentence stays", () => {
  const s = "كان عرض اتحاد TNA أحدث عرض من سلسلة العروض.";
  assert.equal(autoFix(s), s);
});

test("two trademarks with any adjective become plural", () => {
  for (const [s, want] of [
    ["حصل فينس مكمان على علامتين تجاريتين فحاديتين لشركته.", "على علامات تجارية فيدرالية لشركته"],
    ["سجلت الشركة علامتين تجاريتين جديدتين في يوليو.", "علامات تجارية جديدة في يوليو"],
    ["سجلت الشركة علامتين تجاريتين إضافيتين في يوليو.", "علامات تجارية إضافية في يوليو"],
    ["سجلت الشركة علامتين تجاريتين في يوليو.", "علامات تجارية في يوليو"],
  ]) {
    const out = fix(s);
    assert.ok(out.includes(want), out);
    assert.ok(!checkArticle("خبر عن شركة", out).some(i => /^dual_/.test(i.code)), out);
  }
});
