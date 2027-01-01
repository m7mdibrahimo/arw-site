import { test } from "node:test";
import assert from "node:assert/strict";
import { fixNearGlossaryNames } from "../scripts/news-qa.ts";
import { sourceNamesMissing } from "../scripts/fightful-watcher.ts";

test("an English word in small letters is not a wrestler's name (INCIDENTS #2029)", () => {
  assert.equal(sourceNamesMissing("That's a pretty damning way to describe it.", "نص").includes("Pretty"), false);
  assert.equal(sourceNamesMissing("Pretty def. Gunther", "نص").includes("Pretty"), true);
  assert.equal(sourceNamesMissing("GUNTHER retained", "نص").some(n => n.toLowerCase() === "gunther"), true);
});

test("a right Arabic word with another first letter never becomes a name", () => {
  const t = "كاميل: يتبقى لي شهر واحد حتى الحصول على حريتي";
  assert.equal(fixNearGlossaryNames(t, ["بريتي"]), t);
  assert.equal(fixNearGlossaryNames("ضد فيروس.", ["فيروز"]), "ضد فيروز.");
});
