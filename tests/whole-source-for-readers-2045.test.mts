import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { proofreadPrompt, SOURCE_LETTERS } from "../scripts/editorial.ts";
import { sourceForWriter } from "../scripts/fightful-watcher.ts";
import { judgePrompt, reviewPrompt } from "../scripts/second-look.ts";

test("whoever checks a story reads as much of its source as the writer did (#2045)", () => {
  const title = "4 Things We Hated & 4 Things We Loved";
  const text = "A sentence of the column. ".repeat(700) + "LASTITEM";
  assert.ok(text.length > 16_000 && text.length < SOURCE_LETTERS);
  const src = { title, text };
  for (const seen of [sourceForWriter(title, text), proofreadPrompt({ title: "عنوان", body: "متن", tags: [] }, title, text, "", []), reviewPrompt("عنوان", "متن", src, ""), judgePrompt([], src)])
    assert.match(seen, /LASTITEM/);
});

test("booking is never «الحجز» (#2045)", () => {
  assert.equal(applyCorrections("سوء حجز قسم السيدات في WWE"), "سوء التخطيط لقسم السيدات في WWE");
  assert.equal(applyCorrections("كثرة النجوم تخلق مشكلات في الحجز."), "كثرة النجوم تخلق مشكلات في ترتيب النزالات.");
  for (const s of ["واجه الجمهور مشكلات في حجز التذاكر.", "حجز مقعده في النزال."]) assert.equal(applyCorrections(s), s);
});
