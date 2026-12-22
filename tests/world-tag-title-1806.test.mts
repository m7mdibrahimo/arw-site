import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCorrections, titleVagueTopic, worldTagTitleFromSource } from "../scripts/news-qa.ts";

const ar = "نزال على بطولة WWE للفرق في عرض WWE RAW";
test("RAW's World Tag Team Championship is not SmackDown's WWE belt (#1806)", () => {
  const fixed = "نزال على بطولة العالم للفرق في عرض WWE RAW";
  assert.equal(worldTagTitleFromSource(ar, "World Tag Team Titles Match Set For WWE Raw"), fixed);
  assert.equal(worldTagTitleFromSource(ar, "WWE World Tag Team Championships: Evans & Penta vs. 946"), fixed);
  assert.equal(worldTagTitleFromSource("بطولة WWE للفرق للسيدات", "WWE World Tag Team Championships"), "بطولة WWE للفرق للسيدات");
});
test("the belt stays when the source names another tag title, or none (#1806)", () => {
  assert.equal(worldTagTitleFromSource(ar, "the WWE Tag Team Championships and the World Tag Team Championships"), ar);
  assert.equal(worldTagTitleFromSource(ar, "number one contenders for the WWE Tag Team Championships"), ar);
  assert.equal(worldTagTitleFromSource(ar, "former WWE star won the AEW World Tag Team Championship"), ar);
  assert.match(readFileSync("scripts/fightful-watcher.ts", "utf8"), /worldTagTitleFromSource\(womensTitleFromSource\(t,/);
});
test("«details of the show's matches» names no match (#1806)", () => {
  assert.ok(titleVagueTopic("WWE SmackDown: تفاصيل نزالات عرض 25 ديسمبر 2026 وكواليسه"));
  assert.equal(titleVagueTopic("تسريبات عرض WWE SmackDown يوم 25 ديسمبر 2026: دانهاوزن يواجه ريكي سينتس في نزال شوارع"), null);
  assert.equal(applyCorrections("سيفوز فريق المحبوبين").text ?? applyCorrections("سيفوز فريق المحبوبين"), "سيفوز فريق محبوبي الجماهير");
});
