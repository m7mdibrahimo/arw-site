import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { wrestlerNotInSource } from "../scripts/news-qa.ts";

const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
const source = "Matt Riddle has admitted that he was never one of Triple H's favorites during his run in WWE. Riddle spoke about his time with the company and said that Triple H liked other wrestlers more than him, and that he always knew it while he was working on the main roster.";

test("Triple H's job is not a wrestler the source never names (INCIDENTS #2014)", () => {
  const body = "قال مات ريدل إن تريبل إتش، المسؤول الإبداعي الأول في WWE، لم يكن يفضله. وأضاف أن المسؤول الإبداعي الأول كان يفضل غيره.";
  assert.deepEqual(wrestlerNotInSource(body, source, names), []);
});

test("an invented wrestler is still refused", () => {
  const body = "قال مات ريدل إن تريبل إتش كان يفضل ويل أوسبراي. وأضاف أن ويل أوسبراي كان الأقرب إليه.";
  assert.deepEqual(wrestlerNotInSource(body, source, names), ["Will Ospreay"]);
});
