import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, nameTheProgramme } from "../scripts/news-qa.ts";

const src = `Ahead of the pay-per-view, Tony Khan sat down with Sports Illustrated's "The Takedown" and shared an update. If you use any quotes from this article, please credit "Sports Illustrated's The Takedown on SI," and provide a h/t to Wrestling Inc. for the transcription.`;

test("«في لقاء صحفي» takes the outlet's name, without its owner (#1842)", () => {
  const right = "تحدث توني خان في مقابلة مع The Takedown on SI عن تعافي ويل أوسبراي.";
  assert.equal(nameTheProgramme("تحدث توني خان في لقاء صحفي عن تعافي ويل أوسبراي.", src), right);
  assert.equal(nameTheProgramme(right, src), right);
});

test("«في حوار صحفي» takes a programme's name too, and stays when the source names none (#1842)", () => {
  const body = "أكد خان في حوار صحفي أنه متفائل.";
  assert.equal(nameTheProgramme(body, "Khan was optimistic during an interview on The Ariel Helwani Show this week."), "أكد خان في برنامج The Ariel Helwani Show أنه متفائل.");
  assert.equal(nameTheProgramme(body, "Khan was optimistic during a media call."), body);
});

test("«Speaking with TribSport while promoting…» names the outlet only in a story that says it was an interview (#1842)", () => {
  const source = "Speaking with TribSport while promoting WWE's December 30 live event, Gable was asked about it.";
  assert.equal(nameTheProgramme("قال غيبل في لقاء صحفي إن الأمر صعب.", source), "قال غيبل في مقابلة مع TribSport إن الأمر صعب.");
  assert.equal(nameTheProgramme("قال غيبل إن الأمر صعب.", source), "قال غيبل إن الأمر صعب.");
  assert.equal(nameTheProgramme("أكد أوستن في مقابلة صحفية أنه سعيد.", "During an interview with OutKick , Austin was asked about it."), "أكد أوستن في مقابلة مع OutKick أنه سعيد.");
  const two = "Speaking with OutKick, he said it. Speaking to TribSport, he denied it.";
  assert.equal(nameTheProgramme("أكد أوستن في مقابلة صحفية أنه سعيد.", two), "أكد أوستن في مقابلة صحفية أنه سعيد.");
});

test("an older programme named later in the source is not where the new words were said (#1842)", () => {
  const source = "Speaking with Muscle Memory at The Big Event, Enzo was asked about it. He hinted in November. Speaking on Allenownz Wrasslin, he said more.";
  assert.equal(nameTheProgramme("تحدث أموري عن عودته. وفي حوار صحفي، سئل عن الجماهير.", source), "تحدث أموري عن عودته. وفي مقابلة مع Muscle Memory، سئل عن الجماهير.");
  assert.equal(nameTheProgramme("تحدث أموري عن عودته.", source), "تحدث أموري عن عودته.");
});

test("«هجوم لاحق للمباراة» reads «هجوم بعد النزال» (#1842)", () => {
  assert.equal(applyCorrections("أصيب في هجوم لاحق للمباراة من ام جيه اف"), "أصيب في هجوم بعد النزال من ام جيه اف");
});
