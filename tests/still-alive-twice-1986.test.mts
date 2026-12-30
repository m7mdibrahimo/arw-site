// INCIDENTS #1986 — one «I'm alive» denial from two sources, a dead-pool site as a rumour site, «heat» as «العداء», «حالة من ارتياح واسع».
import test from "node:test";
import assert from "node:assert/strict";
import { sameAliveDenial } from "../scripts/fightful-watcher";
import { duplicatePrompt } from "../scripts/editorial";
import { applyCorrections, deadPoolIsGuessing, heatIsCrowdHate } from "../scripts/news-qa";

test("the same person's «still alive» answer is one story", () => {
  assert.equal(sameAliveDenial("Ric Flair Confirms He&#8217;s Still Alive", "ric-flair-forced-confirm-hes-alive-website-declares-him-dead"), true);
  assert.equal(sameAliveDenial("Ric Flair Confirms He's Still Alive", "ric-flair-confirms-he-is-done-with-aew"), false);
  assert.equal(sameAliveDenial("Ric Flair Confirms He's Still Alive", "hulk-hogan-not-dead"), false);
  assert.equal(sameAliveDenial("Sting Says WCW Spirit Is Alive In AEW", "sting-announces-return-date"), false);
  assert.match(duplicatePrompt({ title: "x", body: "y", tags: [] } as any, []), /لو الخبر المنشور نفسه فيه نفس الرد/);
});
test("a dead pool guesses deaths", () => {
  const t = "موقع متخصص في رصد شائعات الوفيات";
  assert.equal(deadPoolIsGuessing(t, "Stiffs.com, a celebrity dead pool website"), "موقع متخصص في توقع وفيات المشاهير");
  assert.equal(deadPoolIsGuessing(t, "Ryan Reynolds of Deadpool"), t);
});
test("heat is the crowd's hatred", () => {
  assert.equal(heatIsCrowdHate("النزالات التقليدية لتحقيق العداء", "their idea of heat"), "النزالات التقليدية لإثارة كراهية الجماهير");
  assert.equal(heatIsCrowdHate("لتحقيق العداء", "a rivalry"), "لتحقيق العداء");
});
test("«حالة من» takes a definite noun", () => {
  assert.equal(applyCorrections("وسادت حالة من ارتياح واسع"), "وسادت حالة من الارتياح الواسع");
  for (const ok of ["حالة من عدم الرضا", "حالة من الغضب الشديد"]) assert.equal(applyCorrections(ok), ok);
});
