import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle } from "../scripts/news-qa.ts";

const duals = (s: string) => checkArticle("عنوان", applyCorrections(s)).filter(i => i.code.startsWith("dual_"));

test("words that only look dual are not refused (#1864)", () => {
  for (const ok of [
    "انضمت إلى مركز الأداء، ولديها خلفية في المصارعة.",
    "لدي الكثير لأقدمه ولديهم الكثير ليوفرونه.",
    "أعتقد أن نزالي الأخير أثبت ذلك.",
    "قال إن لقبي الأول كان حلما، ومواجهتي القادمة أهم.",
    "تحدث ذا روك عن المدير السابق هارفي ويبلمان.",
  ]) assert.deepEqual(duals(ok), [], ok);
});

test("real duals of the same words are still refused (#1864)", () => {
  for (const bad of ["ظهر المصارع مع ولديه في الحلبة.", "احتفل بولديه بعد العرض.", "شهد العرض نزالي السلم والقفص.", "فاز بلقبي الفئات النسائية والرجالية."])
    assert.ok(duals(bad).length, bad);
});

test("a 2-0 record is reworded before the check (#1864)", () => {
  const out = applyCorrections("ليصبح سجله الاحترافي في الملاكمة انتصارين دون أي هزيمة.");
  assert.equal(out, "ليصبح سجله الاحترافي في الملاكمة اثنين من الانتصارات دون أي هزيمة.");
  assert.equal(applyCorrections(out), out);
  assert.deepEqual(duals(out), []);
});
