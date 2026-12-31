import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { wrestlerNotInSource } from "../scripts/news-qa.ts";

// INCIDENTS #1993: Fightful wrote «Tala Tonga» next to «Tama Tonga», and the right «تالا تونغا» was refused 21 times.
const pad = " Kevin Owens def. Gunther. Shiloh Hill def. Kit Wilson. Steel Cage Match: Cody Rhodes def. Baron Corbin.".repeat(3);
const story = "احتفظ فريق إم إف تي (تاما تونغا وتالا تونغا) ببطولة الفرق.";
const gl = { "Tama Tonga": "تاما تونغا", "Talla Tonga": "تالا تونغا" };

test("the source's one-letter spelling of the same man is not a swapped name", () => {
  const src = "The MFTs (Tama Tonga & Tala Tonga) (c) def. The Street Profits." + pad;
  assert.deepEqual(wrestlerNotInSource(story, src, gl), []);
  const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
  assert.ok(!wrestlerNotInSource(story, src, names).some(n => /Tonga/.test(n)));
});

test("a relative the source never names is still refused", () => {
  assert.deepEqual(wrestlerNotInSource(story, "The MFTs (Tama Tonga & Tonga Loa) won." + pad, gl), ["Talla Tonga"]);
  assert.deepEqual(wrestlerNotInSource(story, "The MFTs (Talla Tonga & JC Mateo) won." + pad, gl), ["Tama Tonga"]);
});
