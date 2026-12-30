// INCIDENTS #1963 — «تمكن من الإهاز على سموكس» (a letter short of «الإجهاز») went live, with «نجح … بنجاح» in one sentence.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { strangeWords, proofreadPrompt } from "../scripts/editorial";
import { reviewPrompt } from "../scripts/second-look";

test("the missing letter and the repeated «بنجاح» are put right", () => {
  assert.equal(applyCorrections("ليتمكن من الإهاز على سموكس"), "ليتمكن من الإجهاز على سموكس");
  assert.equal(applyCorrections("للإهاز على خصمه"), "للإجهاز على خصمه");
  assert.equal(applyCorrections("نجح الثنائي في الدفاع عن بطولة WWE NXT للفرق بنجاح."), "نجح الثنائي في الدفاع عن بطولة WWE NXT للفرق.");
  for (const ok of ["دافع الفريق عن بطولة WWE NXT للفرق بنجاح.", "نجح العرض. واستمر الفريق في الدفاع عن البطولة بنجاح."]) assert.equal(applyCorrections(ok), ok);
});
test("a word no other story has is handed to both readers, everyday words and names are not", () => {
  const body = "تمكن رومان رينز من الإهتخاز على خصمه في الحلبة خلال العرض";
  assert.deepEqual(strangeWords("رومان رينز يفوز بالنزال", body), ["الإهتخاز"]);
  assert.match(proofreadPrompt({ title: "عنوان", body, tags: [] }, "t", "s", "", []), /لم تظهر في أي خبر آخر[^\n]*\nالإهتخاز\n/);
  assert.match(reviewPrompt("عنوان", body, { title: "", text: "" }, ""), /لم تظهر في أي خبر آخر[^\n]*\nالإهتخاز\n/);
  assert.doesNotMatch(proofreadPrompt({ title: "عنوان", body: "فاز رومان رينز على خصمه في الحلبة", tags: [] }, "t", "s", "", []), /لم تظهر في أي خبر آخر/);
});
