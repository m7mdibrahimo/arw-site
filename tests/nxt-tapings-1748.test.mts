import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, showOnWrongWeekday } from "../scripts/news-qa.ts";
import { clearlyDifferentStories, extraWinners, countDistinctResults, tapingResultsRule, tapingTitleDates } from "../scripts/fightful-watcher.ts";

test("duals that refused the Raw start-time story are reworded (#1748)", () => {
  for (const [bad, good] of [
    ["تقديم موعد انطلاق عرض WWE RAW في آخر عرضين لعام 2026", "تقديم موعد انطلاق عرض WWE RAW في آخر عروض عام 2026"],
    ["ينطلق مبكرا خلال آخر عرضين من عام 2026", "ينطلق مبكرا خلال آخر عروض عام 2026"],
    ["بسبب تسجيل عرضين في ليلة واحدة خلال يومي 21 و28 ديسمبر.", "بسبب تسجيل أكثر من عرض في ليلة واحدة في 21 و28 ديسمبر."],
    ["في العرضين القادمين من البرنامج.", "في العروض القادمة من البرنامج."],
    ["نتائج تسجيلات عرض WWE NXT ليومي 22 و29 ديسمبر", "نتائج تسجيلات عرض WWE NXT لأيام 22 و29 ديسمبر"],
    ["يقام بين يومي 22 و29 ديسمبر", "يقام بين 22 و29 ديسمبر"],
    ["يقام في يومي 13 و14 أكتوبر", "يقام في 13 و14 أكتوبر"],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => i.code.startsWith("dual_")), []);
  }
});

test("a taping may run on any day, an episode may not (#1748)", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  assert.equal(showOnWrongWeekday("سجل اتحاد WWE عرض WWE NXT يوم 16 ديسمبر في أورلاندو.", undefined, now), null);
  assert.ok(showOnWrongWeekday("أقيم عرض WWE NXT يوم 16 ديسمبر في أورلاندو.", undefined, now));
  assert.ok(showOnWrongWeekday("سجل اتحاد WWE الحلقة. وأقيم عرض WWE NXT يوم 16 ديسمبر.", undefined, now));
});

test("every way Ringside words a win counts as a result (#1748)", () => {
  const src = "Kali Armstrong picked up a victory over Zaria, while BirthRight defeated Sean Legacy and Dorian Van Dux.\nUltranueva successfully defended their NXT Tag Team Championships against Vanity Project.\nMyles Borne defeated Tony D’Angelo in a Last Man Standing Match.";
  assert.equal(countDistinctResults(src), 4);
  assert.equal(countDistinctResults(src.replace(/\n/g, " ")), 4);
  assert.equal(countDistinctResults('Tommaso Ciampa (c) def. Mike Bailey to retain the title. Kali Armstrong def. Zaria.'), 2);
  assert.equal(countDistinctResults("Ultranueva successfully defended the titles when they defeated Vanity Project."), 1);
  const win = (n: string) => `🏆 **الفائز:** ${n}`;
  assert.equal(extraWinners(src, ["كالي", "بيرثرايت", "أولترانويفا", "مايلز بورن"].map(win).join("\n\n")), 0);
  assert.equal(extraWinners(src, ["كالي", "بيرثرايت", "أولترانويفا", "مايلز بورن", "ليزي"].map(win).join("\n\n")), 1);
});

test("a show's results are not a copy of the story that announced its card (#1748)", () => {
  const card = "three-championship-matches-christmas-chaos-mixed-tag-match-made-official-for-12-22-wwe-nxt";
  assert.ok(clearlyDifferentStories("WWE NXT Spoilers For 12/22 And 12/29 (Taped On 12/16)", card));
  assert.ok(!clearlyDifferentStories("Three Title Matches Set For 12/22 WWE NXT", card));
  assert.ok(!clearlyDifferentStories("WWE NXT Spoilers For 12/22 And 12/29 (Taped On 12/16)", "wwe-nxt-spoiler-results-december-29-2026"));
});

test("the writer is told a taped show's matches are over (#1748)", () => {
  assert.match(tapingResultsRule("WWE NXT Spoilers For 12/22 And 12/29 (Taped On 12/16)"), /🏆/);
  assert.match(tapingResultsRule("WWE NXT Spoiler Results for December 29, 2026"), /مسجل/);
  assert.equal(tapingResultsRule("WWE NXT Results (12/15)"), "");
});

test("a taping's headline carries the days it airs, not the day we published (#1748)", () => {
  const src = "WWE NXT Spoilers For 12/22 And 12/29 (Taped On 12/16)";
  assert.equal(tapingTitleDates("نتائج تسجيلات عرض WWE NXT (17 ديسمبر 2026): تفاصيل عروض 22 و29 ديسمبر", src), "نتائج تسجيلات عرض WWE NXT (22 و29 ديسمبر 2026)");
  assert.equal(tapingTitleDates("نتائج تسجيلات عرض WWE NXT (17 ديسمبر 2026): غرايسون والر ضد ميسون روك", src), "نتائج تسجيلات عرض WWE NXT (22 و29 ديسمبر 2026): غرايسون والر ضد ميسون روك");
  assert.equal(tapingTitleDates("نتائج عرض WWE NXT (22 ديسمبر 2026)", src), "نتائج عرض WWE NXT (22 ديسمبر 2026)");
  assert.equal(tapingTitleDates("نتائج عرض WWE NXT (15 ديسمبر 2026)", "WWE NXT Results (12/15)"), "نتائج عرض WWE NXT (15 ديسمبر 2026)");
  const body = "سجل اتحاد WWE حلقات عرض WWE NXT المقررة في 22 و29 ديسمبر.";
  assert.ok(!checkArticle("نتائج تسجيلات عرض WWE NXT (22 و29 ديسمبر 2026)", body).some(i => i.code === "title_date_not_in_body"));
});

test("the other wordings of two shows, and two phrases of 17 December (#1749)", () => {
  for (const [bad, good] of [
    ["سيتم تسجيل عرضين من WWE SmackDown بعد نهايته.", "سيتم تسجيل أكثر من عرض من WWE SmackDown بعد نهايته."],
    ["آخر عرضين له هذا العام.", "آخر عروض له هذا العام."],
    ["تصوير حلقتين من عرض WWE SmackDown.", "تصوير أكثر من حلقة من عرض WWE SmackDown."],
    ["يبدأ البث مبكرا في كلا العرضين.", "يبدأ البث مبكرا في كل عرض."],
    ["أكد أن مصارعي المحترفين لا يعتزلون.", "أكد أن المصارعين المحترفين لا يعتزلون."],
    ["ستواجه كيندال غراي في نزال من نوع Two-out-of-Three Falls يوم 5 يناير.", "ستواجه كيندال غراي في نزال بنظام 2 من 3 سقطات يوم 5 يناير."],
  ]) {
    const out = applyCorrections(bad);
    assert.equal(out, good);
    assert.equal(applyCorrections(out), out);
    assert.deepEqual(checkArticle("عنوان", out).filter(i => i.code.startsWith("dual_")), []);
  }
});
