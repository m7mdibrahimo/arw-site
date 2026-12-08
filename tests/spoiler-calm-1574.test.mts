import { test } from "node:test";
import assert from "node:assert/strict";
import { stillSpoiler, holdUntil, showEndFor, recentEventWords } from "../worker/src/index.ts";
import { showSurprise } from "../scripts/fightful-watcher.ts";

const H = 3600_000;

test("#1574 a match made for a coming show, rules or a quote is not a show spoiler; an attack or a win is", () => {
  assert.equal(showSurprise("Seth Rollins Set To Face The 946 With Mystery Partner At WWE Wrestlepalooza 2026", "سيث رولينز يواجه فريق ذا 946 برفقة شريك مجهول في عرض WWE Wrestlepalooza 2026"), false);
  assert.equal(showSurprise("WWE Reveals Rules For John Cena Classic", "اتحاد WWE يكشف عن قواعد بطولة جون سينا الكلاسيكية"), false);
  assert.equal(showSurprise("Seth Rollins Attacked By Royce Keys And The 946 During WWE Raw", "رويس كيز وفريق ذا 946 يهاجمون سيث رولينز في عرض WWE RAW"), true);
  assert.equal(showSurprise("", "رويس كيز يثبت ري فينيكس وفريق ذا 946 يفوز بالنزال الرئيسي"), true);
});

test("#1574 a story the meaning check called clean is not held on words when it names no fresh show", () => {
  const now = Date.parse("2026-12-08T23:00:00Z");
  const items = [{ title: "نتائج عرض WWE RAW 7 ديسمبر 2026", date: "2026-12-08T04:30:00Z" }];
  const recent = recentEventWords(items, now, 6);
  assert.deepEqual(recent, []);
  // MJF's quote «لن يعود للمصارعة أبدا», a Survivor Series result from 10 days ago, the week's winners and losers
  assert.equal(stillSpoiler({ why: "title", title: "ام جيه اف عن ويل أوسبراي: تسببت في ارتجاج دماغي له وأنا فخور بذلك ولن يعود للمصارعة أبدا" }, { social_spoiler: false }, recent), false);
  assert.equal(stillSpoiler({ why: "title", title: "الكشف عن الشخص الذي اتخذ قرار فوز فريق ذا بلودلاين على فريق ذا 946 في عرض WWE Survivor Series" }, { social_spoiler: false }, recent), false);
  // still held: the meaning check says spoiler
  assert.equal(stillSpoiler({ why: "ai", title: "رويس كيز يثبت ري فينيكس" }, { social_spoiler: true }, recent), true);
  // a clean verdict on a story naming a show whose results were updated 2 hours ago: the words still hold it
  const fresh = recentEventWords([{ title: "نتائج عرض AEW WrestleDream 2026", date: new Date(now - 2 * H).toISOString() }], now, 6);
  assert.equal(stillSpoiler({ why: "title", title: "هانجمان يفوز في عرض AEW WrestleDream" }, { social_spoiler: false }, fresh), true);
});

test("#1574 a result is held 6 hours from the show's end, a return 18 hours", () => {
  const at = Date.parse("2026-12-08T08:25:00Z"), end = Date.parse("2026-12-08T04:30:00Z");
  assert.equal(holdUntil({ at, reason: "result", endAt: end }), end + 6 * H);
  assert.equal(holdUntil({ at, reason: "show" }), at + 6 * H);
  assert.equal(holdUntil({ at, reason: "return", endAt: end }), at + 18 * H);
});

test("#1574 the show's end is its results report's last update", () => {
  const now = Date.parse("2026-12-08T09:00:00Z");
  const items = [{ title: "نتائج عرض WWE RAW 7 ديسمبر 2026", date: "2026-12-08T04:30:00Z" }, { title: "نتائج عرض AEW Dynamite", date: "2026-12-08T03:00:00Z" }];
  assert.equal(showEndFor("رويس كيز يثبت ري فينيكس في عرض WWE RAW", items, now), Date.parse("2026-12-08T04:30:00Z"));
  assert.equal(showEndFor("خبر عن تعاقد جديد", items, now), 0);
});
