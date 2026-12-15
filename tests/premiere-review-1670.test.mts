// INCIDENTS #1670: أخبار 2026-12-15.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fixEventCalledMovie, applyCorrections } from "../scripts/news-qa.ts";
import { reviewHeadings } from "../scripts/fightful-watcher.ts";

test("a film's premiere keeps «فيلم»", () => {
  const src = "The former WWE Champion showed up at the Avengers: Doomsday world premiere in Los Angeles.";
  const ar = "حضر العرض العالمي الأول لفيلم Avengers: Doomsday في لوس أنجلوس";
  assert.equal(fixEventCalledMovie(ar, src), ar);
  assert.equal(fixEventCalledMovie("بعد مشاهدة فيلم I Play Rocky", "at the I Play Rocky screening at The Grove"), "بعد مشاهدة فيلم I Play Rocky");
});

test("every item heading of a hated/loved review reaches the prompt, in order", () => {
  const src = 'episode of "WWE Raw!" Hated: He was right there WWE Considering it was. Written by A Loved: Shiloh Hill shows out WWE The mission. Written by B Loved: John Cena Classic focuses on wrestling WWE The John';
  const heads = reviewHeadings(src);
  assert.equal(heads.length, 3);
  assert.match(heads[2], /^Loved: John Cena Classic focuses on wrestling/);
  assert.deepEqual(reviewHeadings("Cody Rhodes loved the match."), []);
});

test("literal translations are corrected", () => {
  assert.equal(applyCorrections("دون أي أضرار جسيمة مستدامة"), "دون أي أضرار دائمة");
  assert.equal(applyCorrections("سيقام في السعودية رغم غياب ذكر الموقع"), "سيقام في السعودية رغم عدم ذكر المكان في الإعلان");
});
