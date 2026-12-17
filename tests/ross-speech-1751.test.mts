import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«غاب عن إلقاء كلمة», «حسم تلك الأمور», custom belt and «نجاحات مالية» are repaired (#1751)", () => {
  assert.equal(applyCorrections("مسيرتهم المهنية، في وقت غاب فيه روس عن إلقاء كلمة بسبب"), "مسيرتهم المهنية، ولم يلق روس كلمة بسبب");
  assert.equal(applyCorrections("تكهنات، قبل أن يتم حسم تلك الأمور من جانب المصارعين وإدارة الاتحاد."), "تكهنات، قبل أن يأتي نفيها من المصارعين وإدارة الاتحاد.");
  assert.equal(applyCorrections("على حزام بطولة مخصص من أوكلاهوما وخوذة"), "على حزام بطولة خاص يحمل اسم أوكلاهوما وخوذة");
  assert.equal(applyCorrections("واشتهر المصارع بتحقيق نجاحات مالية كبيرة خلال مسيرته"), "وجمع المصارع أموالا كثيرة خلال مسيرته");
  for (const s of ["غاب روس عن العرض", "تم حسم اللقب", "حزام بطولة مخصص للفائز"]) assert.equal(applyCorrections(s), s);
});
