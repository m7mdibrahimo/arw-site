import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { liveNameForms } = createRequire(import.meta.url)("../lib/show-seo.cjs");

// INCIDENTS #1618: a dated «بث مباشر» page names the show the ways people search its live stream (structured data only).
test("live page alternateName carries live wording, dates and English", () => {
  const f = liveNameForms({ name: "عرض سماك داون", en: "WWE SmackDown", eventDate: "2026-12-04", arDay: "4 ديسمبر 2026" });
  for (const x of ["بث مباشر سماك داون", "سماك داون مباشر", "عرض سماك داون 04.12.2026", "WWE SmackDown Live", "WWE SmackDown December 4 2026 Live", "بث مباشر سماكداون"]) assert.ok(f.includes(x), x);
  assert.ok(f.length <= 14);
  assert.equal(new Set(f).size, f.length);
});
test("no empty names when the English name is missing", () => {
  const f = liveNameForms({ name: "عرض الرو", en: "", eventDate: "2026-12-07", arDay: "" });
  assert.ok(f.every((x) => x && !/undefined/.test(x)));
  assert.ok(f.includes("بث مباشر الراو"));
});
