// INCIDENTS #1942: a taped show told as held on a day to come, a review with no owner and «الليلة» for its date, men's pronouns for women.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, queenNotDaughter, reviewCrewNamed, tapedNotHeld, tonightInTitle, womenWinnersPronouns } from "../scripts/news-qa.ts";

test("a taped show airs on its day, it was not held on it", () => {
  const src = "WWE SmackDown Spoiler Results for January 1, 2027", at = "2026-12-29T04:24:10Z";
  assert.equal(tapedNotHeld("شهد عرض WWE SmackDown الذي أقيم مساء الأول من يناير 2027 أحداثا", src, at), "شهد عرض WWE SmackDown المسجل الذي يذاع يوم 1 يناير 2027 أحداثا");
  assert.equal(tapedNotHeld("العرض الذي أقيم يوم 1 يناير", src, at), "العرض المسجل الذي يذاع يوم 1 يناير");
  for (const ok of ["العرض الذي أقيم يوم 28 ديسمبر 2026", "العرض الذي يذاع يوم 1 يناير"]) assert.equal(tapedNotHeld(ok, src, at), ok);
  assert.equal(tapedNotHeld("الذي أقيم يوم 1 يناير 2027", "WWE SmackDown Results", at), "الذي أقيم يوم 1 يناير 2027");
});

test("a review says whose opinion it is and keeps the show's date", () => {
  const src = "WWE RAW 12/28/2026: 3 Things We Hated & 3 Things We Loved\nWelcome to Wrestling Inc.'s weekly review";
  const out = reviewCrewNamed("شهد عرض WWE RAW الأخير أحداثا مثيرة وعودة جاكوب فاتو.\n\nما كرهناه\n\n- النهايات: كثيرة.", src);
  assert.equal(out, "شهد عرض WWE RAW الأخير أحداثا مثيرة وعودة جاكوب فاتو. وهذه الآراء لفريق عمل موقع Wrestling Inc.\n\nما كرهناه\n\n- النهايات: كثيرة.");
  assert.equal(reviewCrewNamed(out, src), out);
  const t = "عرض WWE RAW (28 ديسمبر 2026): ثلاثة أمور كرهناها وثلاثة أمور أحببناها";
  assert.equal(tonightInTitle(t, Date.parse("2026-12-29T04:59:00Z")), t);
});

test("women winners keep women's pronouns", () => {
  const b = (w: string, p: string) => `**المواجهة الأولى: نزال فرق**\n\nنجحت ليفيا وماكنزي بعد ${p} على راي.\n\n🏆 **${w}:** ليفيا`;
  assert.equal(womenWinnersPronouns(b("الفائزات", "فوزهم")), b("الفائزات", "فوزهن"));
  assert.equal(womenWinnersPronouns(b("الفائزون", "فوزهم")), b("الفائزون", "فوزهم"));
  const two = `${b("الفائزون", "فوزهم")}\n\n${b("الفائزات", "فوزهم")}`;
  assert.equal(womenWinnersPronouns(two), `${b("الفائزون", "فوزهم")}\n\n${b("الفائزات", "فوزهن")}`);
});

test("a quote keeps «The Queen», and three names are fixed", () => {
  assert.equal(queenNotDaughter("ابنته شارلوت: «سعيد برؤية ابنتي شارلوت فلير»", "Great Seeing The Queen @MsCharlotteWWE"), "ابنته شارلوت: «سعيد برؤية الملكة شارلوت فلير»");
  assert.equal(queenNotDaughter("«ابنتي شارلوت»", "The Queen is my daughter"), "«ابنتي شارلوت»");
  assert.equal(applyCorrections("بطولة WWE الولايات المتحدة للسيدات"), "بطولة الولايات المتحدة للسيدات");
  assert.equal(applyCorrections("بطولة NWA العالمية للوزن الخفيف للناشئين"), "بطولة NWA العالمية للوزن الخفيف");
  assert.equal(applyCorrections("بحركة تونغان ديث غريب"), "بحركة قبضة الموت التونغية");
});
