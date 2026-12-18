import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tonightInTitle, checkArticle, BLOCKING_QA_CODES } from "../scripts/news-qa.ts";

// INCIDENTS #1773: «… عرض WWE SmackDown الليلة (18 ديسمبر)» went live as «… عرض WWE SmackDown ال»
const now = Date.parse("2026-12-18T13:05:00Z");
test("today's date right after «الليلة» or «اليوم» goes without eating the word", () => {
  assert.equal(tonightInTitle("دليل مشاهدة وتفاصيل وموعد انطلاق عرض WWE SmackDown الليلة (18 ديسمبر)", now), "دليل مشاهدة وتفاصيل وموعد انطلاق عرض WWE SmackDown الليلة");
  assert.equal(tonightInTitle("موعد عرض WWE SmackDown الليلة 18 ديسمبر 2026", now), "موعد عرض WWE SmackDown الليلة");
  assert.ok(!/(?:^|\s)ال(?:\s|$)/.test(tonightInTitle("موعد عرض WWE SmackDown اليوم 18 ديسمبر", now)));
  assert.equal(tonightInTitle("خطط جايدا باركر في عرض WWE SmackDown ليلة 18 ديسمبر", now), "خطط جايدا باركر في عرض WWE SmackDown الليلة");
  assert.equal(tonightInTitle("خطط جايدا باركر في عرض WWE SmackDown يوم 18 ديسمبر", now), "خطط جايدا باركر في عرض WWE SmackDown الليلة");
});

test("a title that ends with a bare «ال» is blocked, «ال ايه نايت» is not", () => {
  const cut = (t: string) => checkArticle(t, "نص الخبر هنا. ".repeat(30)).some(i => i.code === "truncated_word" && i.field === "title");
  assert.ok(cut("دليل مشاهدة عرض WWE SmackDown ال"));
  assert.ok(!cut("نزال للمصارع ال ايه نايت في عرض WWE RAW القادم"));
  assert.ok(BLOCKING_QA_CODES.includes("truncated_word"));
});

test("no published title is cut after «ال»", () => {
  const dir = path.join(import.meta.dirname, "..", "content", "news");
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith(".md")))
    assert.ok(!/^title: ".*\s(?:ال|لل)"$/m.test(fs.readFileSync(path.join(dir, f), "utf8")), f);
});
