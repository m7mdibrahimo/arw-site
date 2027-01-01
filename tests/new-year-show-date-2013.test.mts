// INCIDENTS #2013 — a show of 31 December 2026 posted on 1 January got «31 ديسمبر 2027», and the man who won at Ice Ribbon was «الفائزة».
import test from "node:test";
import assert from "node:assert/strict";
import { alignTitleDateToSource, womenPromotionLabels } from "../scripts/fightful-watcher.ts";

test("the year written in the source's own date wins over the publish day's", () => {
  const src = "https://www.fightful.com/wrestling/ajpw-new-years-eve-results-12-31-26/ AJPW New Year's Eve Results (12/31/26): X";
  assert.equal(alignTitleDateToSource("نتائج عرض AJPW (1 يناير 2027): س", src, "", "2027-01-01T03:23:00"), "نتائج عرض AJPW (31 ديسمبر 2026): س");
  assert.equal(alignTitleDateToSource("نتائج عرض X (1 يناير 2027): س", "X Results (12/31/2026)", "", "2027-01-01T03:23:00"), "نتائج عرض X (31 ديسمبر 2026): س");
  assert.equal(alignTitleDateToSource("نتائج عرض X (1 يناير 2027): س", "https://www.ringsidenews.com/x-results-december-31-2026/", "", "2027-01-01T03:23:00"), "نتائج عرض X (31 ديسمبر 2026): س");
});
test("a man who wins in a women's promotion keeps «الفائز» when the report tells men and women apart", () => {
  const t = "Ice Ribbon 'RibbonMania' Results (12/31/26)";
  const body = "فازت هيكاري مينامي على ماكوماكي.\n\n🏆 **الفائزة:** هيكاري مينامي\n\nفاز شوجي إيشيكاوا على توتورو ساتسوكي.\n\n🏆 **الفائز:** شوجي إيشيكاوا";
  assert.equal(womenPromotionLabels(t, body), body);
  assert.match(womenPromotionLabels(t, "فاز رينا على هانا.\n\n🏆 **الفائز:** رينا"), /الفائزة:\*\* رينا/);
});
