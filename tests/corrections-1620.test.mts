import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1620: «تايتتشي» بتاء زيادة، و«أنت لست مفترضا أن» ترجمة حرفية.
test("Taichi is spelled as the glossary", () => {
  assert.equal(applyCorrections("زاك سيبر جونيور وتايتتشي"), "زاك سيبر جونيور وتايتشي");
  assert.equal(applyCorrections("فاز تايتتشي"), "فاز تايتشي");
});
test("you're not supposed to → ليس من المفترض أن", () => {
  assert.equal(applyCorrections("أوه، أنت لست مفترضا أن تكون في WWE"), "أوه، ليس من المفترض أن تكون في WWE");
});
