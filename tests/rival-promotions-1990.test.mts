// INCIDENTS #1990 — «WWE وWCW يتنافسن», «حذاءه وكرسي تركهن», «منذ يوليو 2027» in December 2026.
import test from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, editFromMemory } from "../scripts/editorial";
import { applyCorrections, rivalPromotionsVerb, showOnWrongWeekday, sinceIsNeverAhead, thingsLeftBehind } from "../scripts/news-qa";

test("two companies never take a people's plural", () => {
  for (const verb of ["يتنافسن", "تتنافسن", "يتنافسون", "تتنافسان"]) assert.match(applyCorrections(`لم تكن WWE وWCW ${verb} على جماهير المصارعة فحسب`), /لم تكن WWE تتنافس مع WCW على جماهير/);
  for (const ok of ["نجمات WWE يتنافسن على اللقب", "نجوم WWE وAEW يتنافسون على الجائزة", "WWE تتنافس مع WCW على الجماهير"]) assert.equal(rivalPromotionsVerb(ok), ok);
});
test("things left in the ring", () => {
  assert.equal(applyCorrections("حيث ظهر فيها حذاءه وكرسي تركهن داخل الحلبة"), "حيث ظهر فيها حذاؤه وكرسي تركها داخل الحلبة");
  for (const ok of ["خلع حذاءه داخل الحلبة", "ودع زميلاته بعد أن تركهن داخل الحلبة"]) assert.equal(thingsLeftBehind(ok), ok);
});
test("«since» a month that hasn't come loses its year", () => {
  const now = new Date("2026-12-30T23:00:00Z");
  assert.equal(sinceIsNeverAhead("لم يظهر في أي نزال متلفز منذ يوليو 2027.", now), "لم يظهر في أي نزال متلفز منذ يوليو.");
  for (const ok of ["غائب منذ يوليو 2026", "غائب منذ ديسمبر 2026", "يعود في يوليو 2027"]) assert.equal(sinceIsNeverAhead(ok, now), ok);
});
test("without the source, no fact is changed from memory", () => {
  const body = "حيث أسس فريق ذا كولينغ الذي ضم إيزي دايم وبروكس جينسن، ثم عاد يوم 4 نوفمبر 2026.";
  const find = "حيث أسس فريق ذا كولينغ الذي ضم إيزي دايم وبروكس جينسن", replace = "حيث انضم إلى فريق ذا كولينغ الذي ضم إيزي دايم وبروكس جينسن";
  const edit = (f: string, r: string, reason = "") => applyProofEdits({ title: "خبر", body, tags: [] }, [{ field: "body", find: f, replace: r, reason }]).applied.length;
  assert.equal(edit(find, replace), 0);
  assert.equal(edit("يوم 4 نوفمبر 2026", "يوم 4 نوفمبر 2026 (الأربعاء)"), 0);
  assert.equal(editFromMemory("مموريال أوديتوريوم", "ميموريال أوديتوريوم", "تصحيح إملائي لاسم الصالة."), false);
  assert.equal(editFromMemory("يوم الإثنين الماضي", "يوم الاثنين الماضي", "إملاء"), false);
});
test("a house show or a moved night is not on the wrong day", () => {
  for (const ok of ["عرض WWE NXT غير المتلفز الذي أقيم يوم 15 أكتوبر 2026", "عرض WWE NXT يوم 4 نوفمبر 2026", "عرض AEW Dynamite: New Year's Smash يوم 1 يناير 2027"]) assert.equal(showOnWrongWeekday(ok), null);
  assert.ok(showOnWrongWeekday("عرض WWE NXT يوم 15 أكتوبر 2026"));
});
