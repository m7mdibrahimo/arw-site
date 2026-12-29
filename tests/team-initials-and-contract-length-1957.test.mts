// INCIDENTS #1957 — «RJW» became «RJ» in one line and «راجيو» in another; «يكشف عن المدة المتبقية في عقده» hid the four years.
import test from "node:test";
import assert from "node:assert/strict";
import { initialsInTeams, teamInitialsWhole, titleVagueTopic } from "../scripts/news-qa";
import { applyProofEdits, editRenamesInitials } from "../scripts/editorial";

const src = "NWW Tag Team Title Match: Midday Motion (Chicago Desailly & RJW) (c) def. Soul Train (Oliver Sudden & Ryan Saint)";
test("a wrestler named by initials keeps all of them", () => {
  assert.deepEqual(initialsInTeams(src), ["RJW"]);
  const text = "فاز فريق Midday Motion (شيكاغو ديسايلي وRJ) (الأبطال) على فريق Soul Train.";
  const fixed = teamInitialsWhole(text, src, { RJW: "آر جي دبليو" });
  assert.equal(fixed, "فاز فريق Midday Motion (شيكاغو ديسايلي وآر جي دبليو) (الأبطال) على فريق Soul Train.");
  assert.equal(teamInitialsWhole(fixed, src, { RJW: "آر جي دبليو" }), fixed);
  assert.match(teamInitialsWhole(text, src), /وRJW\)/);
  assert.equal(teamInitialsWhole(text, "Midday Motion (Chicago & RJ) def. Soul Train"), text);
});
test("the copy editor never makes up a name for initials", () => {
  const find = "(شيكاغو ديسايلي وRJW)";
  assert.ok(editRenamesInitials(find, "(شيكاغو ديسايلي وراجيو)", src));
  assert.ok(!editRenamesInitials(find, "(شيكاغو ديسايلي وآر جي دبليو)", src));
  assert.ok(!editRenamesInitials("فاز بالـDQ", "فاز بالاستبعاد", src));
  const { applied } = applyProofEdits({ title: "نتائج", tags: [], body: "فاز فريق " + find + "." }, [{ field: "body", find, replace: "(شيكاغو ديسايلي وراجيو)", reason: "" }] as any, src);
  assert.equal(applied.length, 0);
});
test("a headline that hides how long the contract runs is refused", () => {
  assert.ok(titleVagueTopic("غونتر يكشف عن المدة المتبقية في عقده مع WWE"));
  for (const t of ["غونتر: عقدي الحالي مع WWE مستمر لأربع سنوات أخرى", "غونتر يكشف أن المدة المتبقية في عقده أربع سنوات"]) assert.equal(titleVagueTopic(t), null, t);
});
