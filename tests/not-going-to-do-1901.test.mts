// INCIDENTS #1901: «This simply wasn't going to do» came out as «لم يكن ليمر ببساطة» in Liv Morgan's quote.
import { test } from "node:test";
import assert from "node:assert/strict";
import { notGoingToDoAndBuildTo } from "../scripts/news-qa.ts";

const src = "“I told y’all… This simply wasn’t going to do. I am an attraction that you ✨build✨ to 🤭";

test("«wasn't going to do» is «not good enough»", () => {
  const fixed = "هذا ببساطة لم يكن كافيا. أنا عامل جذب يحتاج إلى تمهيد طويل...";
  assert.equal(notGoingToDoAndBuildTo("هذا الأمر لم يكن ليمر ببساطة. أنا عنصر جذب يبنى له الترقب...", src), fixed);
  assert.equal(notGoingToDoAndBuildTo(fixed, src), fixed);
});

test("without the idiom in the source nothing changes", () => {
  const same = "هذا الأمر لم يكن ليمر ببساطة. أنا عنصر جذب يبنى له الترقب";
  assert.equal(notGoingToDoAndBuildTo(same, "It wasn't going to do any harm. The show was an attraction."), same);
});
