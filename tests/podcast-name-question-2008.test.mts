// INCIDENTS #2008 — «بودكاست What's Your Story؟», «اقتربت الحلقة الأخيرة من العرض» and «توجه أحد مشجعي … للتركيز على كيز» reached the site.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix } from "../scripts/news-qa";
import { lessonsForSource } from "../scripts/editorial";
import { reviewPrompt } from "../scripts/second-look";

test("a name's own question mark at the end of a statement stays the name's", () => {
  const title = "ستيفاني مكمان تعلن انتهاء بودكاست What's Your Story?";
  assert.equal(autoFix(title), title);
});

test("a real Arabic question still ends on the Arabic mark", () => {
  assert.equal(autoFix("هل يعود النجم إلى AEW?"), "هل يعود النجم إلى AEW؟");
  assert.equal(autoFix("متى يقام عرض Night of Champions?"), "متى يقام عرض Night of Champions؟");
  assert.equal(autoFix("من يفوز في عرض Night of Champions?"), "من يفوز في عرض Night of Champions؟");
  assert.equal(autoFix("ما موعد عرض Saturday Night Main Event?"), "ما موعد عرض Saturday Night Main Event؟");
});

test("the last episode is near, and a fan wants attention", () => {
  assert.equal(applyCorrections("حيث اقتربت الحلقة الأخيرة من العرض. وبعد"), "حيث اقترب موعد الحلقة الأخيرة. وبعد");
  assert.equal(applyCorrections("عندما توجه أحد مشجعي فريق ذا بلودلاين للتركيز على كيز أثناء"), "عندما حاول أحد مشجعي فريق ذا بلودلاين لفت انتباه كيز أثناء");
  assert.equal(applyCorrections("توجه أوبا فيمي إلى الحلبة للتركيز على لقبه"), "توجه أوبا فيمي إلى الحلبة للتركيز على لقبه");
});

test("both bots know the phrases, and the reviewer reads each sentence alone", () => {
  const src = "The final episode is almost upon us. With Love being the true OTC. A fan decided to get his attention.";
  for (const right of [/الزعيم القبلي الأصلي/, /اقترب موعد الحلقة الأخيرة/, /لفت انتباه/]) assert.match(lessonsForSource(src), right);
  assert.match(reviewPrompt("عنوان", "نص", { title: "t", text: src }, ""), /كأنك زائر مش شايف المصدر/);
});
