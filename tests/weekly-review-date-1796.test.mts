import { test } from "node:test";
import assert from "node:assert/strict";
import { datedColumnTitle } from "../scripts/fightful-watcher.ts";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1796
test("a weekly review titled with the year alone takes its show's day", () => {
  const url = "https://www.wrestlinginc.com/2351330/wwe-smackdown-december-18-2026-hated-loved-opinion-review/";
  const raw = "WWE SmackDown 12/18/2026: 3 Things We Hated And 3 Things We Loved";
  const rest = "ثلاثة أمور كرهناها وثلاثة أمور أحببناها";
  assert.equal(datedColumnTitle(`عرض WWE SmackDown 2026: ${rest}`, raw, url, "/nonexistent"), `عرض WWE SmackDown (18 ديسمبر 2026): ${rest}`);
  const event = `عرض AEW Dynamite Winter Is Coming 2026: ${rest}`;
  assert.equal(datedColumnTitle(event, raw, url, "/nonexistent"), event);
});

test("the wrong words of the SmackDown review and the CMLL report are corrected", () => {
  assert.equal(applyCorrections("أندرادي إل إيدولو (لا صومبرا)"), "أندرادي إل إيدولو (لا سومبرا)");
  assert.equal(applyCorrections("كانثيربيروس ديل إنفيرنو (كانثيربيرو وفيروس)"), "كانسيربيروس ديل إنفيرنو (كانسيربيرو وفيروس)");
  assert.equal(applyCorrections("مع دانهاوزن ورئيسية رجل خبز الزنجبيل"), "مع دانهاوزن ورجل خبز الزنجبيل");
});
