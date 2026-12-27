// INCIDENTS #1900: «زوجته وابنيهما» refused the Brodie Lee anniversary story in every try.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, checkArticle } from "../scripts/news-qa.ts";

const corr = (s: string): string => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
const fix = (s: string) => corr(autoFix(corr(s)));

test("two sons, daughters and brothers become plurals before the check", () => {
  for (const [s, want] of [
    ["توفي عن عمر يناهز 41 عاما، تاركا خلفه زوجته وابنيهما.", "زوجته وأولادهم."],
    ["ظهر مع ابنيه في عرض WWE RAW", "مع أولاده في عرض"],
    ["قدمت الهدية لطفليها بعد العرض", "لأولادها بعد العرض"],
    ["احتفل مع ابنتيه بعد الفوز", "مع بناته بعد الفوز"],
    ["تدرب مع شقيقيه منذ الطفولة", "مع إخوته منذ الطفولة"],
    ["تفوق على البرنامج بين عامي 1995 و1998", "بين عام 1995 وعام 1998"],
    ["فاز باللقب في عامي 2017 و2023.", "في عام 2017 وعام 2023."],
    ["خلال شهري أكتوبر ونوفمبر", "خلال شهر أكتوبر وشهر نوفمبر"],
  ]) {
    const out = fix(s);
    assert.ok(out.includes(want), out);
    assert.equal(fix(out), out);
    const issues = checkArticle("خبر عن مصارع في WWE", out);
    assert.ok(!issues.some(i => /^dual_/.test(i.code)), JSON.stringify(issues));
  }
});

test("one son and «he has» stay", () => {
  for (const s of ["ظهر مع ابنه في العرض", "ولديه خلفية في الملاكمة", "ابني يحب المصارعة"]) assert.equal(fix(s), s);
});
