import { test } from "node:test";
import assert from "node:assert/strict";
import { alignTitleDateToSource } from "../scripts/fightful-watcher.ts";
import { ageDecadeFromSource, applyCorrections, stillScheduled, titleVagueTopic } from "../scripts/news-qa.ts";

test("a show date with no year in the source takes the year it was published in (#1836)", () => {
  const src = "https://www.fightful.com/wrestling/nwa-powerrr-results-12-19/ NWA Powerrr Results (12/19)";
  assert.equal(alignTitleDateToSource("نتائج عرض NWA Powerrr (19 ديسمبر 2023): فوز فلان", src, "", "2026-12-23T16:09:32"), "نتائج عرض NWA Powerrr (19 ديسمبر 2026): فوز فلان");
  assert.equal(alignTitleDateToSource("نتائج عرض X (30 ديسمبر 2027): فوز فلان", "X Results (12/30)", "", "2027-01-02T10:00:00"), "نتائج عرض X (30 ديسمبر 2026): فوز فلان");
  assert.equal(alignTitleDateToSource("نتائج عرض X (22 ديسمبر 2025): فوز فلان", "X Results (12/22/2025)", "", "2026-12-23T10:00:00"), "نتائج عرض X (22 ديسمبر 2025): فوز فلان");
  assert.equal(alignTitleDateToSource("نتائج عرض X (19 ديسمبر 2026): فوز فلان", src), "نتائج عرض X (19 ديسمبر 2026): فوز فلان");
});

test("«into his 50s» is the fifties (#1836)", () => {
  assert.equal(ageDecadeFromSource("الاستمرار وهو في عقده الخامس، واصفا", "continue wrestling into his 50s"), "الاستمرار وهو في الخمسينيات من عمره، واصفا");
  assert.equal(ageDecadeFromSource("وهو في عقده الخامس", "He is 45."), "وهو في عقده الخامس");
});

test("a plan still standing is not «كان من المقرر» (#1836)", () => {
  const src = "MJF is advertised to appear at Holiday Bash, while Takeshita is scheduled to face Wardlow.";
  assert.equal(stillScheduled("وكان من المقرر أن يظهر ام جيه اف، كما كان من المقرر أن يواجه تاكيشيتا واردلو.", src), "ومن المقرر أن يظهر ام جيه اف، ومن المقرر أن يواجه تاكيشيتا واردلو.");
  const off = "He was scheduled to face Wardlow. MJF is scheduled to appear.";
  assert.equal(stillScheduled("وكان من المقرر أن يواجه", off), "وكان من المقرر أن يواجه");
});

test("a headline that hides the problem, and names (#1836)", () => {
  assert.ok(titleVagueTopic("بولي راي: خسارة النجم غونتر للنزالات أقل إزعاجا مقارنة بهذه المشكلة"));
  assert.equal(titleVagueTopic("بولي راي: ما يقلقني هو فقدان غونتر هيبته وليس خسارته للنزالات"), null);
  assert.equal(applyCorrections("تدخل سيلاس ماسون بعد فوز سيراينا فيل."), "تدخل سايلاس ميسون بعد فوز سيرينا فيل.");
  assert.equal(applyCorrections("عودتهم من عرض معرض هواتامو 2026"), "عودتهم من عرض في معرض ويتامو 2026");
});
