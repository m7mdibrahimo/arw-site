// INCIDENTS #1886: «an incredible professional wrestler» came out «مصارع محترف ومذهل», and an interview taped before a show
// that is over read as if the match was still to come.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«incredible professional wrestler» is one description, not two", () => {
  assert.equal(applyCorrections("وهو مصارع محترف ومذهل."), "وهو مصارع محترف مذهل.");
  assert.equal(applyCorrections("يعد مصارعا محترفا ومذهلا للغاية"), "يعد مصارعا محترفا مذهلا للغاية");
  const ok = "مصارع محترف ومدرب في الاتحاد.";
  assert.equal(applyCorrections(ok), ok);
});

test("the writer is told how to date an interview taped before a finished show", () => {
  assert.match(fs.readFileSync("editorial/style-guide.md", "utf8"), /مقابلة اتسجلت قبل عرض خلص/);
});
