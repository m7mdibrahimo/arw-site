import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, somewhatReluctant } from "../scripts/news-qa.ts";

const dual = (body: string) => checkArticle("نتائج عرض NOAH The New Year", body).some(i => i.code === "dual_noun");

test("«كيد ليكوس 2 فريق …» is a numbered name, not two teams (NOAH results, INCIDENTS #2026)", () => {
  assert.equal(dual("هزم لويس مانتي، كيد ليكوس 1 وكيد ليكوس 2 فريق مانابو سويا، يوكي إيينو وهيرويا ناميكي."), false);
  assert.equal(dual("هزم فريق لويس مانتي وكيد ليكوس #1 وكيد ليكوس #2 فريق مانابو سويا."), false);
});

test("a real «2 عرض» is still refused", () => {
  assert.equal(dual("يقيم الاتحاد 2 عرض في اليابان."), true);
  assert.equal(dual("يقام العرض يوم 1 يناير، ويشهد العرض 2 نزال على الألقاب."), true);
  assert.equal(dual("فاز كيد ليكوس على منافسه، ثم خاض 2 نزال."), true);
});

test("«somewhat reluctantly» is «بشيء من التردد» (Tamyra Mensah Stock)", () => {
  const text = "مشيرة إلى أنها تعتزل بكثير من التردد.";
  assert.equal(somewhatReluctant(text, "So yes, I retire somewhat reluctantly…"), "مشيرة إلى أنها تعتزل بشيء من التردد.");
  assert.equal(somewhatReluctant(text, "I retire very reluctantly."), text);
  assert.equal(applyCorrections("أكدت تاميرا ميناس ستوك"), "أكدت تاميرا منساه ستوك");
});
