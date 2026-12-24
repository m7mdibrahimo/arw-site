import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«لمسرته الطويلة» is «لمسيرته», and an ended run is said simply (#1844)", () => {
  assert.equal(applyCorrections("ليضع بذلك نقطة النهاية لمسرته الطويلة مع اتحاد TNA"), "لتنتهي بذلك مسيرته الطويلة مع اتحاد TNA");
  assert.equal(applyCorrections("في مسرتها مع WWE"), "في مسيرتها مع WWE");
  assert.equal(applyCorrections("عبر عن مسرته بالفوز"), "عبر عن مسرته بالفوز");
});

test("a wave and a thumbs up (#1844)", () => {
  assert.equal(applyCorrections("تلقى إشارة بيده وعلامة الإعجاب من المخرج المخضرم."), "لوح له المخرج المخضرم بيده ورفع إبهامه إعجابا.");
});

test("Top Guy Enterprises has one spelling (#1844)", () => {
  for (const bad of ["Top Guy Enterprises", "Top Guys Enterprises", "توب جايز إنتربرايزس"]) assert.equal(applyCorrections("فريق " + bad + " في العرض"), "فريق توب غاي إنتربرايزس في العرض");
  assert.equal(applyCorrections("Mustafa Ali Joins Top Guy Enterprises"), "Mustafa Ali Joins Top Guy Enterprises");
  const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
  assert.equal(names["Top Guy Enterprises"], "توب غاي إنتربرايزس");
  assert.equal(names["Protostar"], "بروتوستار");
});

test("X-Division is «X Division» (#1844)", () => {
  assert.equal(applyCorrections("بطولة TNA إكس دييفجن مرة"), "بطولة TNA X Division مرة");
});
