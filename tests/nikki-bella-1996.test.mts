// INCIDENTS #1996 — the Nikki Bella / Seth Rollins story: «أعتترف», a loose "two years ago" as an exact count of months,
// «تصريحات صحفية» for a named programme, and two opponents called «الثنائي».
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nameTheProgramme, showYearNotSpan } from "../scripts/news-qa";

test("the extra letter, «بمن فيهم», and opponents who are no team", () => {
  assert.equal(applyCorrections("لكنني أعتترف بأنني"), "لكنني أعترف بأنني");
  assert.equal(applyCorrections("ونعتترف بذلك"), "ونعترف بذلك");
  assert.equal(applyCorrections("أعترف بذلك وأعتقد أن الافتتاح ناجح"), "أعترف بذلك وأعتقد أن الافتتاح ناجح");
  assert.equal(applyCorrections("خدع الجميع، بما فيهم نيكي بيلا"), "خدع الجميع، بمن فيهم نيكي بيلا");
  assert.equal(applyCorrections("ومن المقرر أن يتواجه الثنائي في عرض WWE RAW"), "ومن المقرر أن تقام المواجهة في عرض WWE RAW");
  const team = "ومن المقرر أن يتواجه الثنائي ذا أوسوز مع فريق آخر";
  assert.equal(applyCorrections(team), team);
});

test("a show the story already dates keeps its year", () => {
  const body = "في عرض SummerSlam عام 2025، كشف رولينز ذلك.\n\n«في عرض SummerSlam قبل أربعة وعشرين شهرا، ظهر رولينز».";
  const out = applyCorrections(body);
  assert.match(out, /«في عرض SummerSlam عام 2025، ظهر رولينز»/);
  assert.equal(applyCorrections(out), out);
  const undated = "في عرض SummerSlam قبل أربعة وعشرين شهرا.";
  assert.equal(showYearNotSpan(undated), undated);
  const two = `SummerSlam عام 2024 وSummerSlam عام 2025. ${undated}`;
  assert.equal(showYearNotSpan(two), two);
});

test("the programme is named when the source both places her there and credits it", () => {
  const ar = "وأوضحت في تصريحات صحفية أن رولينز تحدث معها.";
  const src = "She appeared on Amazing Arizonans and shared that Rollins spoke to her. If the quote is used, please credit Amazing Arizonans with an H/T to Fightful.";
  assert.equal(nameTheProgramme(ar, src), "وأوضحت في برنامج Amazing Arizonans أن رولينز تحدث معها.");
  assert.equal(nameTheProgramme(ar, "She appeared on Monday Night Raw and shared that."), ar);
});
