// INCIDENTS #1894: «لهزيمتين» and «دفعاه» refused the Danhausen and CM Punk stories in every try.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, checkArticle } from "../scripts/news-qa.ts";

const corr = (s: string): string => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
const fix = (s: string) => corr(autoFix(corr(s)));

test("two losses and «pushed him» are repaired before the check", () => {
  for (const [s, want] of [
    ["ورغم تعرضه لهزيمتين في عروض المصارعة المستقلة في شهر يناير", "ورغم تعرضه للخسارة مرتين في عروض المصارعة المستقلة"],
    ["حقق 31 انتصارا مقابل هزيمتين في عام 2026", "مقابل الخسارة مرتين في عام 2026"],
    ["أنهى العام بهزيمتين فقط", "بالخسارة مرتين فقط"],
    ["وأضاف أن العمر وعالم التمثيل في هوليوود قد دفعاه لتحقيق هذا التغيير", "قد دفعته لتحقيق هذا التغيير"],
    ["وأضاف أن مات وجيف هاردي دفعاه إلى دخول الحلبة", "دفعوه إلى دخول الحلبة"],
  ]) {
    const out = fix(s);
    assert.ok(out.includes(want), out);
    assert.equal(fix(out), out);
    const issues = checkArticle("خبر عن مصارع في WWE", out);
    assert.ok(!issues.some(i => /^dual_/.test(i.code)), JSON.stringify(issues));
  }
});

test("other words that look like them stay", () => {
  for (const s of ["دفعه الجمهور إلى العودة", "تعرض لهزيمة واحدة في يناير"]) assert.equal(fix(s), s);
});
