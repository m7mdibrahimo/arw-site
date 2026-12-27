// INCIDENTS #1895: «عادت بنية سي ام عضلة سي ام بانك الجسدية» and «تحول بانك الجسدية» went live in the CM Punk physique story.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, BLOCKING_QA_CODES, checkArticle, nameStartedTwice } from "../scripts/news-qa.ts";

const corr = (s: string): string => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };

test("a name broken off and written again blocks the story", () => {
  const bad = "عادت بنية سي ام عضلة سي ام بانك الجسدية لتكون محط اهتمام واسع.";
  assert.equal(nameStartedTwice(bad), "سي ام عضلة سي ام بانك");
  const issues = checkArticle("خبر عن سي ام بانك في WWE", bad);
  assert.ok(issues.some((i) => i.code === "repeated_phrase" && i.excerpt === "سي ام عضلة سي ام بانك"));
  assert.ok(BLOCKING_QA_CODES.includes("repeated_phrase"));
});

test("full names, and two people with the same start, pass", () => {
  for (const s of [
    "عادت بنية سي ام بانك الجسدية لتثير الجدل من جديد.",
    "واجه إيه جيه ستايلز ضد إيه جيه لي في العرض.",
    "قال سي ام بانك إن سي ام بانك القديم انتهى.",
  ]) assert.equal(nameStartedTwice(s), null);
});

test("«تحول بانك الجسدي»", () => {
  assert.equal(corr("استعرض تحول بانك الجسدية منذ مراهقته"), "استعرض تحول بانك الجسدي منذ مراهقته");
  for (const s of ["تغير قدراته الجسدية", "تحول اللياقة الجسدية"]) assert.equal(corr(s), s);
});
