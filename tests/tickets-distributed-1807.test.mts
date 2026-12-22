import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

const fix = (s: string) => applyCorrections(s).replace(/\s+/g, " ").trim();

test("tickets «distributed» are not «sold» (#1807)", () => {
  assert.equal(
    fix("أن مبيعات التذاكر لعرض AEW Revolution المقرر إقامته في أبريل 2027 قد تجاوزت حاجز 12,100 تذكرة موزعة."),
    "أن عدد التذاكر الموزعة لعرض AEW Revolution المقرر إقامته في أبريل 2027 قد تجاوز 12,100 تذكرة.",
  );
  assert.equal(fix("مبيعات تذاكر العرض تجاوزت 9,000 تذكرة"), "مبيعات تذاكر العرض تجاوزت 9,000 تذكرة");
});

test("«سعة استيعابية» is written simply (#1807)", () => {
  assert.equal(fix("سعة استيعابية تبلغ 21,157 مقعدا"), "سعة تبلغ 21,157 مقعدا");
});
