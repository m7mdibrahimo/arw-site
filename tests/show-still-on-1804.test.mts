import { test } from "node:test";
import assert from "node:assert/strict";
import { demoteMainEventWhileOn, showStillOn, fixInventedEntrantCount, applyCorrections } from "../scripts/news-qa.ts";

const srcTitle = "WWE RAW Results, Highlights and Key Moments for December 21, 2026";
const src = "The show kicks off at 7:00 PM ET on Netflix. The Bloodline (“Main Event” Jey Uso, Jimmy Uso) will appear.";
const title = "نتائج عرض WWE RAW (21 ديسمبر 2026): فوز بيكي لينش في الحدث الرئيسي";
const body = "**المواجهة الأولى: نزال فرق**\nفاز فريق ذا 946.\n\n**الحدث الرئيسي (Main Event): نزال فردي**\n\nفي الحدث الرئيسي للعرض، فازت بيكي لينش.";
const during = new Date("2026-12-22T01:04:00Z"), after = new Date("2026-12-22T03:00:00Z");

test("the last finish of a show still on air is not the main event (#1804)", () => {
  const out = demoteMainEventWhileOn(title, body, srcTitle, src, during);
  assert.ok(!(out.title + out.body).includes("الحدث الرئيسي"));
  assert.ok(out.body.includes("**المواجهة الثانية: نزال فردي**"));
  assert.ok(out.title.endsWith("فوز بيكي لينش"));
});

test("a finished show, or a source that names its main event, keeps it (#1804)", () => {
  assert.deepEqual(demoteMainEventWhileOn(title, body, srcTitle, src, after), { title, body });
  assert.deepEqual(demoteMainEventWhileOn(title, body, srcTitle, src + " It is time for the main event.", during), { title, body });
  assert.equal(showStillOn("WWE RAW Results", src, during), false);
  assert.equal(showStillOn("AEW Dynamite Results for July 8, 2026", "The show kicks off at 8:00 PM ET", new Date("2026-07-09T01:00:00Z")), true);
});

test("«multi-woman ladder match» gets no invented number (#1804)", () => {
  assert.equal(fixInventedEntrantCount("إقامة نزال سداسي بالسلالم", "a multi-woman ladder match"), "إقامة نزال بالسلالم");
  assert.equal(fixInventedEntrantCount("إقامة نزال سداسي بالسلالم", "a multi-woman ladder match with six women"), "إقامة نزال سداسي بالسلالم");
  assert.equal(applyCorrections("لولا فيتز وبرافا أمريكانو").replace(/\s+/g, " "), "لولا فايس وبرافو أمريكانو");
});
