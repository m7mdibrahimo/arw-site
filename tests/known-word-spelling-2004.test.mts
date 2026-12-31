// INCIDENTS #2004 — «بيكيفيو أوليمبيكو» was published beside «بيكينيو بيروث» in one match.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { goodNames } = createRequire(import.meta.url)("../lib/english-results.cjs");
const site = { "Pequeño Magia": "بيكينيو ماغيا", "Pequeño Pierroth": "بيكينيو بيروث", "Pequeño Mercurio": "بيكينيو ميركوريو", "Ana One": "آنا وان", "Ana Two": "أنا تو", "Ana Three": "آنا ثري" };

test("a word the site always spells one way keeps that spelling in a new name", () => {
  assert.deepEqual(goodNames(["Pequeño Olímpico"], { "Pequeño Olímpico": "بيكيفيو أوليمبيكو" }, site), { "Pequeño Olímpico": "بيكينيو أوليمبيكو" });
});
test("a word spelled two ways, or a quite different one, is left as written", () => {
  assert.deepEqual(goodNames(["Ana Four"], { "Ana Four": "انا فور" }, site), { "Ana Four": "انا فور" });
  assert.deepEqual(goodNames(["Pequeño Olímpico"], { "Pequeño Olímpico": "الصغير أوليمبيكو" }, site), { "Pequeño Olímpico": "الصغير أوليمبيكو" });
  assert.deepEqual(goodNames(["Rain Conway"], { "Rain Conway": "رين كونواي" }), { "Rain Conway": "رين كونواي" });
});
