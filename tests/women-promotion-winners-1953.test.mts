// INCIDENTS #1953 — Stardom Dream Queendom: «الفائزون» over two women, team names spelled in Arabic letters, Bayley's house shows.
import test from "node:test";
import assert from "node:assert/strict";
import { womenPromotionLabels } from "../scripts/fightful-watcher.ts";
import { applyCorrections } from "../scripts/news-qa.ts";

test("winners of a women's promotion are always feminine", () => {
  const t = "Stardom Dream Queendom Results (12/29/26): Rina Captures World Of Stardom Title";
  assert.equal(womenPromotionLabels(t, "🏆 **الفائزون:** فريق H.A.T.E."), "🏆 **الفائزات:** فريق H.A.T.E.");
  assert.equal(womenPromotionLabels(t, "نص\n\n🏆 **الفائز:** رينا"), "نص\n\n🏆 **الفائزة:** رينا");
  assert.equal(womenPromotionLabels(t, "🏆 **الفائزات:** مايكا وهاناكو"), "🏆 **الفائزات:** مايكا وهاناكو");
});
test("other shows, and joint shows with a men's promotion, are left alone", () => {
  const line = "🏆 **الفائزون:** ميستيكو وتمبلاريو";
  for (const t of ["CMLL Results (12/29/26)", "NJPW x Stardom Historic X-Over Results"]) assert.equal(womenPromotionLabels(t, line), line);
});
test("team names stay English, house shows are untelevised shows", () => {
  assert.equal(applyCorrections("فريق غودز أيه وفريق إتش.أي.تي.إي (كونامي)"), "فريق God's Eye وفريق H.A.T.E. (كونامي)");
  assert.equal(applyCorrections("في عروض WWE خارج القاعات التلفزيونية"), "في عروض WWE غير المتلفزة");
});
