import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fixNearGlossaryNames } from "../scripts/news-qa.ts";

// GCW Deck The Halls results (INCIDENTS #1703): a joined «و» hid a one-letter slip from the glossary check.
test("a near glossary name behind «و» takes the glossary spelling", () => {
  assert.equal(fixNearGlossaryNames("وسي بي إيه وديويوس كاس ولوجان", ["ديفيوس كاس"]), "وسي بي إيه وديفيوس كاس ولوجان");
  assert.equal(fixNearGlossaryNames("وديفيوس كاس", ["ديفيوس كاس"]), "وديفيوس كاس");
  assert.equal(fixNearGlossaryNames("فاز وجيمي يوسو", ["جاي يوسو"]), "فاز وجيمي يوسو");
  assert.equal(fixNearGlossaryNames("وجيف هاردي", ["مات هاردي"]), "وجيف هاردي");
});

test("GCW and CMLL names are in the glossary", () => {
  const g = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf8"));
  assert.equal(g["Atticus Cogar"], "أتيكوس كوجار");
  assert.equal(g["SLADE"], "سليد");
  assert.equal(g["Shockercito"], "شوكيرسيتو");
});
