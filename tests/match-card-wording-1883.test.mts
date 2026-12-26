// INCIDENTS #1883: Death Riders glued into one word, «يلتقي … ضد», and HBO Max called «Max» in a show preview.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("Death Riders is two words", () => {
  assert.equal(applyCorrections("هاجم فريق ديثرايدرز خصومه"), "هاجم فريق ديث رايدرز خصومه");
});

test("«يلتقي» takes «مع», and «في نزال ضد» stays", () => {
  assert.equal(applyCorrections("يلتقي جون موكسلي وويلر يوتا ضد فريق ذا كات."), "يلتقي جون موكسلي وويلر يوتا مع فريق ذا كات.");
  const ok = "يلتقي الجمهور مع كيفن نايت في نزال ضد داريوس مارتن.";
  assert.equal(applyCorrections(ok), ok);
});

test("the platform is HBO Max", () => {
  assert.equal(applyCorrections("عبر شبكة TNT ومنصة Max."), "عبر شبكة TNT ومنصة HBO Max.");
  const ok = "عبر منصة HBO Max.";
  assert.equal(applyCorrections(ok), ok);
});
