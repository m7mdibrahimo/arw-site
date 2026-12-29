// INCIDENTS #1946: «خطاب كلامي» became «كلمة للجماهير» and left «أول كلمة للجماهير قدمته … كان».
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("the promo correction keeps the sentence's masculine agreement", () => {
  assert.equal(
    applyCorrections("أول خطاب كلامي قدمته أمام الكاميرات كان دون أي تدريب مسبق"),
    "أول خطاب قدمته أمام الكاميرات كان دون أي تدريب مسبق",
  );
});
