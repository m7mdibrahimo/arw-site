// INCIDENTS #1889: duals that refused the JBL, Hardys and Righteous stories in every try, and «اسمين حلبة … تمنحهم» in the Paige story.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix } from "../scripts/news-qa.ts";

const corr = (s: string): string => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
const fix = (s: string) => corr(autoFix(corr(s)));

test("the duals that refused the stories are made plural before the check", () => {
  for (const [s, want] of [
    ["كيف حقق مات وجيف أول لقب لهما في WWE على حسابه", "أول لقب لهم في WWE"],
    ["مات وجيف هاردي سينهيان مسيرتهم في WWE", "سينهون مسيرتهم"],
    ["موضحا أن النجوم يتمتعان بصلابة كبيرة", "النجوم يتمتعون بصلابة"],
    ["مع اعتقاده بأنهما تعرضا لغرامة مالية بسبب الشجار", "بأنهم تعرضوا لغرامة مالية"],
    ["أن فريق ذا هارديز مثلا مصدر إلهام كبير له وجعلاه يرغب في دخول عالم المصارعة", "مثلوا مصدر إلهام كبير له وجعلوه يرغب"],
  ]) {
    const out = fix(s);
    assert.ok(out.includes(want), out);
    assert.equal(fix(out), out);
  }
  for (const s of ["ضرب مثلا على ذلك", "مهما حدث في العرض", "كان الحكم في أنهم تعرضوا للظلم"]) assert.equal(fix(s), s);
});

test("names are not people, and a name is chosen as a name", () => {
  assert.equal(fix("بايج تكشف عن اسمين حلبة كادت WWE أن تمنحهم لها"), "بايج تكشف عن أسماء حلبة كادت WWE أن تمنحها لها");
  assert.ok(fix("في النهاية، اختارت بايج مستلهمة الاسم من شخصية في مسلسل").includes("اختارت اسم بايج مستلهمة الاسم من"));
});
