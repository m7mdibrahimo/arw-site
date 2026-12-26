// INCIDENTS #1887: «megalomaniacal» written as «control freaks», and a quote that lost «one of the» and its subject.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, megalomaniacNotControlFreak, oneOfTheBestInQuote } from "../scripts/news-qa.ts";

test("megalomaniacal is «بالعظمة», a control freak stays «بالسيطرة»", () => {
  const body = "الأولوية للنساء المهووسات بالسيطرة";
  assert.equal(megalomaniacNotControlFreak(body, "prioritizes megalomaniacal thots"), "الأولوية للنساء المهووسات بالعظمة");
  assert.equal(megalomaniacNotControlFreak(body, "He is a control freak"), body);
});

test("a quote opening on a bare superlative gets its subject back when the source says «one of the»", () => {
  const body = "قائلا: «أفضل المصارعين المحترفين على مر التاريخ، فهو صانع الأمطار»";
  assert.equal(oneOfTheBestInQuote(body, "Okada is one of the most decorated professional wrestlers"), "قائلا: «هو من أفضل المصارعين المحترفين على مر التاريخ، فهو صانع الأمطار»");
  assert.equal(oneOfTheBestInQuote(body, "The best wrestlers ever"), body);
  const ok = "«أفضل المصارعين على مر التاريخ يعملون هنا»";
  assert.equal(oneOfTheBestInQuote(ok, "one of the best"), ok);
});

test("occasions are «من بينها», people stay «من بينهم»", () => {
  assert.equal(applyCorrections("تحالف الثنائي في مناسبتين، من بينهم مشاركتهم معا"), "تحالف الثنائي في مناسبتين، من بينها مشاركتهم معا");
  assert.equal(applyCorrections("ثلاثة نجوم، من بينهم سامي زين"), "ثلاثة نجوم، من بينهم سامي زين");
});
