import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fullNameForLee } from "../scripts/news-qa.ts";

const names = JSON.parse(readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));

test("«أوضح لي» is Dragon Lee, not «to me» (#1861)", () => {
  assert.equal(fullNameForLee("كشف دراغون لي عن قصته. وأوضح لي أنه كان مترددا.\n\nوأشار لي إلى زوجته.", names),
    "كشف دراغون لي عن قصته. وأوضح دراغون لي أنه كان مترددا.\n\nوأشار دراغون لي إلى زوجته.");
});

test("«قال لي» in a quote, or with no Lee or two of them, stays (#1861)", () => {
  for (const s of [
    "تحدث دراغون لي: «زوجتي قالت، ثم قال لي المدرب نعم».",
    "تحدث دراغون لي:\n> ثم قال لي المدرب نعم",
    "تحدث دراغون لي: \"ثم قال لي المدرب نعم\"",
    "وأوضح لي أنه كان مترددا.",
    "واجه دراغون لي منافسه كيث لي. وأوضح لي أنه جاهز.",
  ]) assert.equal(fullNameForLee(s, names), s);
});
