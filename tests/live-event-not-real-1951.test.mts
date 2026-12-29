// INCIDENTS #1951 — "live event" written «عرض حقيقي», "prove a point" and "will defend" translated word for word.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { lessonsForSource } from "../scripts/editorial";
import { lessonOf } from "../scripts/second-look";

test("literal wordings are put right before publishing", () => {
  assert.equal(applyCorrections("مع أغنية هندري في عرض حقيقي أقيم في صالة ماديسون سكوير جاردن"), "مع أغنية هندري في عرض مباشر غير متلفز أقيم في صالة ماديسون سكوير جاردن");
  assert.equal(applyCorrections("وأشار التلفزيون والتقارير الصحفية إلى هذا التراجع"), "وأشارت تقارير صحفية إلى هذا التراجع");
  assert.equal(applyCorrections("وهو يريد إثبات نقطة مفادها أن النجم"), "وهو يريد إثبات أن النجم");
  assert.equal(applyCorrections("حيث سيخوض دفاعا عن بطولة AEW العالمية"), "حيث سيدافع عن بطولة AEW العالمية");
});
test("sound sentences stay as they are", () => {
  for (const ok of ["قدم عرضا حقيقيا للقوة", "يخوض نزالا دفاعا عن بطولة WWE", "الإصابة حقيقية"]) assert.equal(applyCorrections(ok), ok);
});
test("a correction's leftover «إلى لـ» is cleaned", () => {
  assert.equal(applyCorrections("كان يهدف إلى لتطوير العداوة"), "كان يهدف إلى تطوير العداوة");
  for (const ok of ["نظر إلى ليف مورغان", "سافر إلى لتوانيا", "انضم إلى لاعبي الفريق"]) assert.equal(applyCorrections(ok), ok);
});
test("a lesson carries no person's name and no English in brackets", () => {
  const src = "WWE's lack of focus on Hendry at the live event";
  const e = { field: "body", find: "x", replace: "y", reason: "", kind: "meaning" } as any;
  assert.equal(lessonOf({ ...e, en: "WWE's lack of focus on Hendry", wrong: "تراجع تركيز فريق الكتابة", right: "تراجع تركيز الاتحاد" }, src), null);
  assert.deepEqual(lessonOf({ ...e, en: "live event", wrong: "عرض حقيقي", right: "عرض غير متلفز (Live Event)" }, src), { en: "live event", wrong: "عرض حقيقي", right: "عرض غير متلفز" });
});
test("the live event lesson is not shown for a premium live event", () => {
  // its own lessons file: the bots rewrite the real one
  const here = process.cwd(), dir = fs.mkdtempSync(path.join(os.tmpdir(), "arw-1951-"));
  fs.mkdirSync(path.join(dir, "editorial"));
  fs.writeFileSync(path.join(dir, "editorial", "lessons.json"), JSON.stringify({ lessons: [{ en: "live event", wrong: "عرض حقيقي", right: "عرض غير متلفز", times: 1, at: "2026-12-29T00:00:00Z" }] }));
  process.chdir(dir);
  try {
    assert.match(lessonsForSource("WWE held a live event in New York"), /عرض غير متلفز/);
    assert.doesNotMatch(lessonsForSource("the next premium live event is Royal Rumble"), /عرض غير متلفز/);
  } finally { process.chdir(here); fs.rmSync(dir, { recursive: true, force: true }); }
});
