import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fixTwoNamesSingularVerb, liveEventCardOnTv, titleVagueTopic, worldTagTitleFromSource } from "../scripts/news-qa.ts";

test("«WWE World Tag Titles» without «Team» is the world belt (#1816)", () => {
  assert.equal(worldTagTitleFromSource("نزال على بطولة WWE للفرق", "Penta And Je'Von Evans To Defend WWE World Tag Titles Against The Usos"), "نزال على بطولة العالم للفرق");
  assert.equal(worldTagTitleFromSource("نزال على بطولة WWE للفرق", "WWE star on the AEW World Tag Titles"), "نزال على بطولة WWE للفرق");
});
test("two names before a match verb take the plural (#1816)", () => {
  assert.equal(fixTwoNamesSingularVerb("بينتا وجيفون إيفانز يدافع عن بطولة العالم للفرق", ""), "بينتا وجيفون إيفانز يدافعون عن بطولة العالم للفرق");
  assert.equal(fixTwoNamesSingularVerb("جيفون إيفانز يدافع عن اللقب", ""), "جيفون إيفانز يدافع عن اللقب");
});
test("a live event's card is not RAW's (#1816)", () => {
  const raw = "Penta To Defend At 12/26 Madison Square Garden Live Event";
  const src = "Evans and Penta are scheduled to defend on RAW. You can check out the full advertised card for this week's show below:";
  const bad = "يستعد بينتا للدفاع عن لقبه في عرض WWE RAW القادم، ضمن بطاقة حافلة تشهد نزال قفص حديدي، ومواجهة على بطولة العالم للسيدات.";
  assert.ok(liveEventCardOnTv(bad, raw, src));
  assert.equal(liveEventCardOnTv("وتضم بطاقة عرض ماديسون سكوير جاردن نزال قفص حديدي ونزال فرق. ويدافع بينتا عن اللقب في عرض WWE RAW.", raw, src), "");
  assert.equal(liveEventCardOnTv(bad, "WWE RAW Card For 12/28", src), "");
  assert.match(readFileSync("scripts/fightful-watcher.ts", "utf8"), /liveEventCardOnTv\(draft\.body, rawTitle, plainText\)/);
});
test("«reveals updates on his recovery» says nothing (#1816)", () => {
  assert.ok(titleVagueTopic("ويل أوسبراي يكشف تطورات تعافيه للحصول على التصريح الطبي"));
  assert.equal(titleVagueTopic("ويل أوسبراي: أتعافى بخطوات صغيرة وأسعى للحصول على التصريح الطبي"), null);
  assert.equal(titleVagueTopic("بري بيلا تكشف مستجدات مقلقة بشأن إصابتها قبل عرض WWE Royal Rumble 2027"), null);
});
