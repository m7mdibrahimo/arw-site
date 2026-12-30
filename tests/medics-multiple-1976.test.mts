// INCIDENTS #1976 — the copy editor invented a medical team, «multiple appearances» came out «مناسبات قليلة», «national TV» the big screen.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, multipleIsNotFew, nationalTvNotBigScreen } from "../scripts/news-qa";
import { applyProofEdits, editInventsMedics } from "../scripts/editorial";

const src = "the referee was like, 'We got to bring you to the back.' I was like, 'This is Sting's last match. Duct tape me up.'";
const find = "وقيام الحكم بتثبيته بالأشرطة اللاصقة", replace = "وقيام الفريق الطبي بلفه بالأشرطة اللاصقة";
test("an edit never brings in doctors the source doesn't have", () => {
  assert.equal(editInventsMedics(find, replace, src), true);
  assert.equal(editInventsMedics(find, replace, src + " Medical staff taped him."), false);
  assert.equal(editInventsMedics("الفريق الطبي لفه", "الفريق الطبي قام بلفه", src), false);
  const story = { title: "خبر", body: "أكمل النزال رغم إصابته " + find + ".", tags: [] };
  assert.equal(applyProofEdits(story, [{ field: "body", find, replace, reason: "" }], src).applied.length, 0);
});
test("multiple appearances are not a few", () => {
  const s = "Ibushi has made multiple wrestling appearances while sidelined.";
  assert.equal(multipleIsNotFew("ظهر في مناسبات قليلة أثناء غيابه", s), "ظهر في عدة مناسبات أثناء غيابه");
  assert.equal(multipleIsNotFew("ظهر في مناسبات قليلة", "He made a few appearances, not multiple appearances."), "ظهر في مناسبات قليلة");
  assert.equal(multipleIsNotFew("ظهر في مناسبات قليلة", "He rarely appeared."), "ظهر في مناسبات قليلة");
});
test("national TV is television, a film stays on the big screen", () => {
  assert.equal(nationalTvNotBigScreen("عند الوصول إلى الشاشات الكبرى", "when you get to national TV"), "عند الوصول إلى شاشات التلفزيون");
  assert.equal(nationalTvNotBigScreen("على الشاشة الكبيرة", "his movie was on national TV"), "على الشاشة الكبيرة");
});
test("spelling: posted photos, keep doing, the winner line", () => {
  assert.equal(applyCorrections("نشرت إيزي دايم صور لها مع الحزام"), "نشرت إيزي دايم صورا لها مع الحزام");
  for (const ok of ["نشرت إيزي دايم مجموعة صور لها", "شاركت في نشر صور لها", "نشرت إيزي دايم عدة صور لها", "نشر سينا صورا له", "بعد أن استمر في المنافسة"]) assert.equal(applyCorrections(ok), ok);
  assert.equal(applyCorrections("وأن استمر فيما أفعله"), "وأن أستمر فيما أفعله");
  assert.equal(applyCorrections("تشاد غيبل (باستمرار الاحتفاظ باللقب)"), "تشاد غيبل (بالاحتفاظ باللقب)");
});
