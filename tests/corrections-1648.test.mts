import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1648: UFC 337 story of 2026-12-13 wrote «نصور الدين إيمافوف».
test("Nassourdine Imavov is «نصر الدين إيمافوف»", () => {
  assert.equal(applyCorrections("ضد نصور الدين إيمافوف في النزال الرئيسي"), "ضد نصر الدين إيمافوف في النزال الرئيسي");
  const names = JSON.parse(readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
  assert.equal(names["Nassourdine Imavov"], "نصر الدين إيمافوف");
});
