// INCIDENTS #1909: Triple H written for Shawn Michaels in a «مثل» list, loose quotes, «الطيدة», and one interview told twice 9 days apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, likeListFromSource, looseQuotesToSource, philBrooksIsPunk } from "../scripts/news-qa.ts";
import { findDuplicateCandidates } from "../scripts/editorial.ts";

const names = JSON.parse(fs.readFileSync("scripts/wrestler-names.json", "utf-8"));
const filler = "There's still so much more for me to do in AEW, it's unhinged how insanely talented our locker room is. ".repeat(10);
const src = `"I really like Nick Khan, when I was growing up, Triple H was one of my all-time favorites, Bruce Prichard and me worked together in MLW," he said. ${filler}WWE's biggest star, Roman Reigns, has been with the promotion for years. "Undertaker was in WWE and they found different things for him to do for decades. Shawn Michaels — one of my all-time favorites — was in WWE for decades."`;

test("a «مثل» list carries the names the source puts together", () => {
  assert.equal(likeListFromSource("النجوم الكبار مثل رومان رينز وأندرتيكر وتريبل إتش قضوا عقودا", src, names), "النجوم الكبار مثل رومان رينز وأندرتيكر وشون مايكلز قضوا عقودا");
  const right = "النجوم الكبار مثل رومان رينز وأندرتيكر وشون مايكلز قضوا عقودا";
  assert.equal(likeListFromSource(right, src, names), right);
  const elsewhere = "مثل رومان رينز وأندرتيكر وتريبل إتش، وتحدث عن شون مايكلز";
  assert.equal(likeListFromSource(elsewhere, src, names), elsewhere);
  const together = "مثل رومان رينز وأندرتيكر وتريبل إتش";
  assert.equal(likeListFromSource(together, "Roman Reigns, Undertaker, Triple H and Shawn Michaels", names), together);
});

test("loose quotes go back to what was said", () => {
  assert.equal(looseQuotesToSource("مؤكدا أنه يرى الاتحاد بيته ومقره الدائم.", "“This is my company,” he proclaimed."), "مؤكدا أنه يرى الاتحاد شركته.");
  assert.equal(looseQuotesToSource("تلقيت تفسيرات لكل شيء عدا سبب", "I got an explanation on everybody else."), "تلقيت تفسيرات عن الجميع، لكن ليس عن سبب");
  assert.equal(looseQuotesToSource("سترى ما سيحدث", "When my contract comes up, you never know."), "لا أحد يعرف ما سيحدث");
  assert.equal(looseQuotesToSource("سترى ما سيحدث، يرى الاتحاد بيته", "You'll see what happens. This is home."), "سترى ما سيحدث، يرى الاتحاد بيته");
});

test("Phil Brooks is explained once; «الوطيدة» is spelled right", () => {
  assert.equal(philBrooksIsPunk("منافقا مثل فيل بروكس، لست مثل فيل بروكس"), "منافقا مثل فيل بروكس (سي ام بانك)، لست مثل فيل بروكس");
  assert.equal(philBrooksIsPunk("سي ام بانك هو فيل بروكس"), "سي ام بانك هو فيل بروكس");
  assert.equal(applyCorrections("بفضل علاقته الطيدة مع نيك خان"), "بفضل علاقته الوطيدة مع نيك خان");
  for (const s of ["علاقته الوطيدة", "علاقة وطيدة"]) assert.equal(applyCorrections(s), s);
});

test("an older story with the same video and the same person reaches the same-story check", () => {
  const now = Date.parse("2026-12-27T18:08:00Z");
  const url = "https://www.youtube.com/watch?v=yF4QT8UFWYM";
  const old = (file: string, title: string, body: string, days: number) => ({ file, title, body, tags: ["ام جيه اف"], date: now - days * 86400_000 }) as any;
  const draft = { title: "ام جيه اف يركز على AEW لكنه لا يستبعد خوض تجربة في WWE", body: `كلام\n\n${url}`, tags: ["ام جيه اف", "AEW"] };
  const news = [old("same.md", "ام جيه اف يصف سي ام بانك بالمنافق", `نص\n\n${url}`, 9), old("other-video.md", "ام جيه اف يتحدث", "https://youtu.be/aaaaaaaaaaa", 9),
    old("other-person.md", "نيك خان يتحدث", url, 9), old("ancient.md", "ام جيه اف يتحدث", url, 40)];
  assert.deepEqual(findDuplicateCandidates(draft, news, now).map(n => n.file), ["same.md"]);
});
