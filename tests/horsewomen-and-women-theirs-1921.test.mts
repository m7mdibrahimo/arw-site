// INCIDENTS #1921: the doubled-«و» correction broke «فور هورس وومن», and «بينهم» was written for two women named apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, womenOnlyTheirs } from "../scripts/news-qa.ts";

const fix = (s: string) => applyCorrections(autoFix(applyCorrections(s)));

test("«وومن» in a name keeps its two waws, the doubled conjunction still goes", () => {
  assert.ok(fix("الأمور المعلقة مع مجموعة فور هورس وومن، يبقى العائق").includes("فور هورس وومن"));
  assert.ok(applyCorrections("ذا وومن أوف ثاوزند هولدز").includes("ذا وومن"));
  assert.equal(applyCorrections("ووكذلك توماسو تشامبا"), "وكذلك توماسو تشامبا");
});

test("a sentence that names only women says «بينهن»", () => {
  const s = "لا تمانع المصارعة بايج العودة إلى الحلبة لمواجهة مرسيدس موني مجددا، مؤكدة وجود قصة جاهزة بينهم نظرا لما حدث خلال مسيرتهم السابقة في WWE.";
  const out = womenOnlyTheirs(s);
  assert.ok(out.includes("جاهزة بينهن نظرا") && out.includes("مسيرتهن السابقة"), out);
  assert.equal(womenOnlyTheirs(out), out);
});

test("men, mixed names and other groups keep «بينهم»", () => {
  for (const s of [
    "يرى كودي رودز أن القصة بينهم وبين رومان رينز لم تنته.",
    "تحدثت بايج عن تريبل إتش ومرسيدس موني والقصة بينهم.",
    "ترى بايج ومرسيدس موني أن الجماهير تصنع الفارق بينهم.",
    "تحدثت بايج عن القصة بينهم.",
    "تحدثت بايج عن نيكي بيلا وعلاقتها السابقة مع جون سينا، مؤكدة أن الثقة بينهم كانت مطلقة.",
    "يستعد إيثان بايج للعرض. وتحدث بايج عن مرسيدس موني والقصة بينهم.",
  ]) assert.equal(womenOnlyTheirs(s), s);
});
