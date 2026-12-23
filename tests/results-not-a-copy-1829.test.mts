import { test } from "node:test";
import assert from "node:assert/strict";
import { clearlyDifferentStories, resultsReportNotACopy } from "../scripts/fightful-watcher.ts";
import { keepSeemsSplit } from "../scripts/news-qa.ts";

const NXT = "WWE NXT Results (12/22/2026): Kendal Grey vs. Thea Hail, Grayson Waller vs. Mason Rook, More";
const guide = { title: "دليل مشاهدة وموعد وتفاصيل عرض WWE NXT الليلة", source_headline: "WWE NXT Preview, Start Time, How To Watch, Location (12/22)" };

test("a results report is not a copy of the show's watch guide (#1829)", () => {
  assert.ok(clearlyDifferentStories(NXT, guide.source_headline));
  assert.ok(resultsReportNotACopy(NXT, guide));
});

test("nor of a story about one match of the show (#1829)", () => {
  assert.ok(resultsReportNotACopy("WWE NXT 12/22/2026 Results", { title: "جاكسون دريك يحتفظ بالبطولة", source_headline: "Jackson Drake Gets Assist In Defending WWE NXT NA Title" }));
});

test("two results reports of one show stay one, and other pages keep Gemini's verdict (#1829)", () => {
  assert.equal(resultsReportNotACopy(NXT, { title: "نتائج عرض WWE NXT", source_title: "WWE NXT 12/22/2026 Results" }), false);
  assert.equal(resultsReportNotACopy(NXT, { title: "تغطية حية لعرض WWE NXT", source_headline: "WWE NXT 12/22/26 W/ Live Updates" }), false);
  assert.equal(resultsReportNotACopy("AEW Continental Classic 2026 Standings And Results Archive", guide), false);
  assert.equal(resultsReportNotACopy("Details On The Future Of The WWE Hall Of Fame", guide), false);
  assert.equal(resultsReportNotACopy(NXT, {}), false);
});

test("«It seems like The Culling split up» keeps its doubt (#1829)", () => {
  const ar = "كما شهدت الأحداث انفصال أعضاء فريق ذا كولينغ بعد خسارتهم.";
  assert.equal(keepSeemsSplit(ar, "It seems like The Culling split up."), "وبدا أن فريق ذا كولينغ انفصل بعد خسارتهم.");
  assert.equal(keepSeemsSplit(ar, "The Culling split up."), ar);
});
