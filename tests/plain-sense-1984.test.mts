// INCIDENTS #1984 — a rock festival written as a wrestling show, «casual response» as «باستهتار», «first ballot» as «الدفعة الأولى».
import test from "node:test";
import assert from "node:assert/strict";
import { reviewPrompt } from "../scripts/second-look";
import { applyCorrections, checkArticle, casualIsNotReckless, firstBallotIsFirstNomination, rockFestivalIsNotAShow } from "../scripts/news-qa";

test("a rock festival is «حفل روك», in the title and the body", () => {
  const s = "NJPW Radio Crazy Results: Three Matches At Rock Festival. The annual rock festival Radio Crazy.";
  for (const t of ["ثلاث مواجهات في عرض روك", "ثلاث مواجهات في عرض روك فيستيفال"]) assert.equal(rockFestivalIsNotAShow(t, s), "ثلاث مواجهات في حفل روك");
  assert.equal(rockFestivalIsNotAShow("ضمن عرض Rock Festival السنوي.", s), "ضمن حفل الروك السنوي.");
  assert.equal(rockFestivalIsNotAShow("في عرض Wrestle Kingdom 21", s), "في عرض Wrestle Kingdom 21");
  assert.equal(rockFestivalIsNotAShow("في عرض روك", "The Rock at Raw"), "في عرض روك");
  const title = "نتائج عرض NJPW Radio Crazy (26 ديسمبر 2026): ثلاث مواجهات في حفل روك";
  assert.equal(applyCorrections(title), title);
  assert.deepEqual(checkArticle(title, "قدم اتحاد NJPW ثلاث مواجهات يوم 26 ديسمبر ضمن حفل الروك السنوي.").filter((i: any) => i.field === "title" && i.severity === "error"), []);
});
test("a casual answer is calm, not reckless", () => {
  assert.equal(casualIsNotReckless("رد على الخبر باستهتار تام قائلا", "had a rather casual response"), "رد على الخبر بهدوء قائلا");
  assert.equal(casualIsNotReckless("تعامل باستهتار", "a casual and careless move"), "تعامل باستهتار");
  assert.equal(casualIsNotReckless("تعامل باستهتار", "he was reckless"), "تعامل باستهتار");
});
test("first ballot is the first nomination", () => {
  assert.equal(firstBallotIsFirstNomination("الجدير بذلك من الدفعة الأولى", "He's a first ballot, you would think."), "الجدير بذلك من أول ترشيح");
  assert.equal(firstBallotIsFirstNomination("كان في الدفعة الأولى", "part of the first class"), "كان في الدفعة الأولى");
});
test("the reviewer is told to check the order of events", () => {
  assert.match(reviewPrompt("عنوان", "نص", { title: "t", text: "x" }, ""), /ترتيب الأحداث غلط/);
});
