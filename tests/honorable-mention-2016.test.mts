import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, sappNamed } from "../scripts/news-qa.ts";

test("«honorable mention» is no reserve name (Matt Riddle story, INCIDENTS #2016)", () => {
  assert.equal(applyCorrections("كان يرى نفسه ضمن الأسماء الاحتياطية البارزة فقط."), "كان يرى نفسه ضمن الأسماء التي تأتي بعد المفضلين مباشرة.");
  assert.equal(applyCorrections("لم يكن ضمن قائمة المصارعين المفضلة لديه."), "لم يكن ضمن قائمة المصارعين المفضلين لديه.");
});

test("an interview with Sean Ross Sapp is not «تصريحات صحفية»", () => {
  const src = "Speaking with Sean Ross Sapp, Riddle admitted that he was not a favorite.";
  assert.equal(sappNamed("وأوضح ريدل في تصريحات صحفية أنه", src), "وأوضح ريدل في حديث مع شون روس ساب من موقع Fightful أنه");
  assert.equal(sappNamed("وأوضح ريدل في تصريحات صحفية أنه", "Riddle admitted that on a podcast."), "وأوضح ريدل في تصريحات صحفية أنه");
});
