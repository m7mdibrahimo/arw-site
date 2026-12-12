import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const seo = require("../lib/show-seo.cjs");

// INCIDENTS #1633: the head spoke «سرفايفر» (8 impressions ever) while people search «سيرفايفر» (5,128).
test("show head uses the searched spelling of Survivor Series", () => {
  const out = seo.showSeoText({ headline: "عرض سرفايفر سيريس 28.11.2026 مترجم", title: "WWE Survivor Series War Games (2026)", programName: "WWE Survivor Series", eventDate: "2026-11-28", day: "28 نوفمبر 2026", isLatest: false });
  assert.match(out.title, /^عرض سيرفايفر سيريس 2026/);
  assert.doesNotMatch(out.title + out.description, /سرفايفر/);
});
test("searchSpelling leaves other words alone", () => {
  assert.equal(seo.searchSpelling("عروض سرفايفر سيريس مترجمة"), "عروض سيرفايفر سيريس مترجمة");
  assert.equal(seo.searchSpelling("عرض سيرفايفر سيريس"), "عرض سيرفايفر سيريس");
});
test("the show's TVSeries carries the program's names, not search intents", () => {
  const names = seo.seriesAltNames("عرض سماك داون", ["دبليو دبليو إي سماك داون", "سماك داون", "سماكداون", "سماك داون الأخير", "عرض سماك داون", "WWE SmackDown", "Friday Night SmackDown", "WWE SmackDown مترجم", "عرض سماك داون الأخير 2026"]);
  assert.deepEqual(names, ["عرض سماك داون", "دبليو دبليو إي سماك داون", "سماك داون", "سماكداون", "WWE SmackDown", "Friday Night SmackDown"]);
  assert.ok(names.length <= 10);
});
