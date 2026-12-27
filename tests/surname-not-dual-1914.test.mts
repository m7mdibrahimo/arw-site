// INCIDENTS #1914: «ديفيد فيلدمان» read as a dual verb, «علامتين تجاريتين فيدراليتين», «لWWE» and «كانا أكثر من مبنى»
// refused the McMahon trademarks story (five tries) and Raven's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, checkArticle, presentDualVerb } from "../scripts/news-qa.ts";

const corr = (s: string): string => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
const fix = (s: string) => corr(autoFix(corr(s)));

test("a surname after a first name is not a dual verb, even when the glossary does not have it", () => {
  assert.equal(presentDualVerb("لعدم رغبة المؤسس ديفيد فيلدمان في البيع"), null);
  assert.equal(presentDualVerb("قال المحامي ديفيد يرلدمان إن القضية انتهت"), null);
});

test("real dual verbs are still caught", () => {
  for (const s of ["سي ام بانك وكودي يخطفان الأنظار", "النجوم يحضران المباراة", "كودي رودز وسيث رولينز سيلعبان"]) assert.ok(presentDualVerb(s), s);
});

test("the other wordings that refused the two stories are repaired before the check", () => {
  for (const [s, want] of [
    ["حصل فينس مكمان على علامتين تجاريتين فيدراليتين لشركته الجديدة.", "على علامات تجارية فيدرالية لشركته"],
    ["تسجيل علامتين تجاريتين جديدتين باسم الشركة.", "علامات تجارية جديدة"],
    ["خدع الموظفين في أكثر من مبنى لWWE ليتأخر.", "مبنى لـ WWE ليتأخر"],
    ["لأن الأستوديو والمكتب كانا مبنيين منفصلين.", "والمكتب في أكثر من مبنى."],
  ]) {
    const out = fix(s);
    assert.ok(out.includes(want), out);
    assert.equal(fix(out), out);
    const issues = checkArticle("خبر عن مصارع في WWE", out);
    assert.ok(!issues.some(i => /^dual_|^glued_latin/.test(i.code)), JSON.stringify(issues));
  }
});
