import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, nameTheProgramme, strangerSurnames } from "../scripts/news-qa.ts";
import { clearlyDifferentStories } from "../scripts/fightful-watcher.ts";

// INCIDENTS #1783
test("a team's headline and its members' headline can be one story", () => {
  assert.equal(clearlyDifferentStories("The New Level Give Morning Weather Report In Los Angeles", "kofi-kingston-xavier-woods-deliver-live-weather-report-promote-aew-revolution"), false);
  assert.equal(clearlyDifferentStories("The New Level Give Morning Weather Report", "matt-jackson-gives-morning-weather-report"), true);
  assert.equal(clearlyDifferentStories("CM Punk Qualifies For The Match", "lash-legend-qualifies-for-the-match"), true);
});

test("a speaker never turns into another surname", () => {
  assert.deepEqual(strangerSurnames("كيفن ناش يتحدث عن WWE\nوفي مقابلة، سئل نيس عن الأمر. وأوضح نيس أن الاتحاد تغير."), [["ناش", "نيس"]]);
  assert.ok(checkArticle("كيفن ناش يتحدث عن WWE", "سئل نيس عن الأمر.", []).some((i) => i.code === "stranger_surname"));
  assert.deepEqual(strangerSurnames("كيفن ناش يتحدث عن WWE\nسئل ناش عن الأمر. وأوضح ناش أن الاتحاد تغير."), []);
  assert.deepEqual(strangerSurnames("سي جيه بيري تتحدث عن نيكي بيلا\nقالت بيري إن القواعد كانت صارمة."), []);
  assert.deepEqual(strangerSurnames("تريبل إتش يتحدث عن WWE\nوأشار إلى أن العرض نجح."), []);
});

test("belts, reported speech and possession", () => {
  assert.equal(applyCorrections("وهم يرتدون أزمة البطولة حول خصورهم"), "وهم يرتدون أحزمة البطولة حول خصورهم");
  assert.equal(applyCorrections("مر بأزمة اللقب الشاغر"), "مر بأزمة اللقب الشاغر");
  assert.equal(applyCorrections("مؤكدا أنه فعل ذلك لتجنب إصابة قدمه قبل نزالنا غدا."), "مؤكدا أنه فعل ذلك لتجنب إصابة قدمه قبل نزالهم غدا.");
  assert.equal(applyCorrections("وقال: «سأستعد قبل نزالنا غدا»."), "وقال: «سأستعد قبل نزالنا غدا».");
  assert.equal(applyCorrections("أحد أصدقاء جزيرة إبستين التابعة لدونالد ترامب"), "أحد أصدقاء جزيرة إبستين");
});

test("Inside the Ropes is named", () => {
  assert.equal(nameTheProgramme("وفي مقابلة صحفية، سئل ناش عن الأمر.", "Speaking to Inside the Ropes, Nash was asked about it."), "وفي مقابلة مع Inside the Ropes، سئل ناش عن الأمر.");
});
