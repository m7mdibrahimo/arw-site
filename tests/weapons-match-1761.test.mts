import { test } from "node:test";
import assert from "node:assert/strict";
import { weaponsMatchNotInSource } from "../scripts/news-qa.ts";

test("Falls Count Anywhere written as «أسلحة مفتوحة» is blocked (INCIDENTS #1761)", () => {
  const src = "The Brawling Birds will challenge WrathLander in a Falls Count Anywhere rematch for the Women's World Tag Team Championship.";
  assert.ok(weaponsMatchNotInSource("دفاع فريق راثلاندر عن البطولة ضد ذا براولنج بيردز في نزال أسلحة مفتوحة.", src));
  assert.equal(weaponsMatchNotInSource("دفاع فريق راثلاندر عن البطولة في نزال التثبيت في أي مكان.", src), null);
});

test("Street Fight is not «أسلحة مفتوحة» either (INCIDENTS #938)", () => {
  assert.ok(weaponsMatchNotInSource("نزال أسلحة مفتوحة يجمع بين بيروس ديل مال", "Street Fight — Triple Threat Tag Team Match: Perros del Mal"));
});

test("a real Weapons Wild match keeps «أسلحة مفتوحة»", () => {
  assert.equal(weaponsMatchNotInSource("نزال أسلحة مفتوحة في Halloween Havoc", "a Weapons Wild Match at Halloween Havoc"), null);
});

import { checkArticle, applyCorrections } from "../scripts/news-qa.ts";

test("a results headline that is only praise is blocked (INCIDENTS #1761)", () => {
  const body = "نص طويل بما يكفي للفحص هنا ".repeat(20);
  const bad = checkArticle("نتائج عرض NWA Powerrr (12 ديسمبر 2026): مواجهات قوية وتصفيات مثيرة", body);
  assert.ok(bad.some(i => i.code === "title_vague_topic"));
  const good = checkArticle("نتائج عرض NWA Powerrr (12 ديسمبر 2026): فوز كايلي بايج على كينزي بايج", body);
  assert.ok(!good.some(i => i.code === "title_vague_topic"));
});

test("«للولاية المتحدة» becomes «للولايات المتحدة»", () => {
  assert.equal(applyCorrections("بطولة NWA للفرق للولاية المتحدة"), "بطولة NWA للفرق للولايات المتحدة");
});
