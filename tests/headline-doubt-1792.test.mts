import fs from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, keepHeadlineDoubt } from "../scripts/news-qa.ts";

// INCIDENTS #1792
test("the doubt in the source's headline stays in the Arabic title", () => {
  const claims = "Sami Zayn Claims He’s Suffering From Torn Shoulder Ligament During WWE SmackDown";
  assert.equal(keepHeadlineDoubt("سامي زين يؤكد معاناته من تمزق في أربطة الكتف", claims), "سامي زين يدعي معاناته من تمزق في أربطة الكتف");
  assert.equal(keepHeadlineDoubt("سامي زين يؤكد معاناته من تمزق", "Sami Zayn Confirms He’s Suffering From Torn Ligament"), "سامي زين يؤكد معاناته من تمزق");
  const appears = "WWE Appears to Edit Out Loud Gunther Chants During SmackDown Broadcast";
  assert.equal(keepHeadlineDoubt("WWE تحذف هتافات الجماهير", appears), "يبدو أن WWE تحذف هتافات الجماهير");
  assert.equal(keepHeadlineDoubt("يبدو أن WWE حذفت هتافات الجماهير", appears), "يبدو أن WWE حذفت هتافات الجماهير");
  assert.equal(keepHeadlineDoubt("هتافات الجماهير تختفي من البث", appears), "هتافات الجماهير تختفي من البث");
});

test("wrong words of the SmackDown night are corrected", () => {
  assert.equal(applyCorrections("شهد العرض الذي تلى عرض WWE WrestlePalooza"), "شهد العرض الذي تلا عرض WWE WrestlePalooza");
  assert.equal(applyCorrections("هتافات «لنذهب يا غونتر»"), "هتافات «هيا يا غونتر»");
  assert.equal(applyCorrections("ضيع جوني جارجانو فرصة ذهبية للمنافسة"), "خسر جوني جارجانو فرصة للمنافسة");
});

test("the corrections run once more after the last refusal check, right before the story is written", () => {
  const src = fs.readFileSync("scripts/fightful-watcher.ts", "utf-8");
  const last = src.lastIndexOf("body: applyCorrections(draft.body) }");
  assert.ok(last > src.indexOf("Refusing to publish post #${postId}") && last < src.indexOf("finalBody = draft.body;", last));
  assert.ok(applyCorrections("دفاع بطولة الولايات المتحدة تريك ويليامز عن لقبه").startsWith("دفاع بطل الولايات"));
});
