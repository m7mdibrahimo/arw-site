// INCIDENTS #1897: the filler cleanup cut «ختاما» out of «تستحق ختاما رائعا» and the story said «تستحق رائعا».
import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeAIWatermarks } from "../scripts/fightful-watcher.ts";

test("«ختاما» and «في الختام» stay when they carry the meaning", () => {
  for (const s of ["أكد أن مسيرته تستحق ختاما رائعا.", "أقيم نزال البطولة في الختام أمام الجماهير.", "كان ختاما مؤثرا."]) assert.equal(sanitizeAIWatermarks(s), s);
});

test("the filler that opens a sentence is still removed", () => {
  assert.equal(sanitizeAIWatermarks("ختاما، شكر الجماهير."), "شكر الجماهير.");
  assert.equal(sanitizeAIWatermarks("فاز باللقب. وفي الختام، شكر الجماهير."), "فاز باللقب. وشكر الجماهير.");
  assert.equal(sanitizeAIWatermarks("فاز باللقب.\n\nفي الختام شكر الجماهير."), "فاز باللقب.\n\nشكر الجماهير.");
});
