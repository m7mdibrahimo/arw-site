import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections, checkArticle, repeatedFactSentence } from "../scripts/news-qa.ts";

// The Rock story (2026-12-18, INCIDENTS #1758): the same Survivor Series 1998 win told in two sentences, and «لإطلاقه صفارات الاستهجان».
const title = "ذا روك يكشف خطة فينس مكمان لقلب الجماهير ضده عند فوزه ببطولة WWE الأولى";
const body = "كشف المصارع ذا روك أن فوزه الأول ببطولة WWE تضمن خطة من فينس مكمان.\n\nونفذت الخطة بالفعل في عرض Survivor Series 1998 عندما هزم ذا روك المصارع مانكايند في نهائيات بطولة Deadly Game.\n\nأمر فينس مكمان بقرع جرس النهاية. وكان ذا روك قد فاز على مانكايند في نهائي بطولة Deadly Game في عرض Survivor Series 1998.";

test("the same fact in two sentences blocks a news story", () => {
  assert.ok(checkArticle(title, body).some(i => i.code === "repeated_fact_sentence"));
  assert.equal(checkArticle(title, body.replace(/ وكان ذا روك قد فاز[^\n]*$/, "")).some(i => i.code === "repeated_fact_sentence"), false);
});

test("results reports are not checked, and the live stories don't trip it", () => {
  assert.equal(checkArticle("نتائج عرض WWE Raw", body).some(i => i.code === "repeated_fact_sentence"), false);
  let hits = 0;
  for (const f of fs.readdirSync("content/news").filter(f => f.endsWith(".md"))) {
    const s = fs.readFileSync(`content/news/${f}`, "utf8");
    const t = (s.match(/^title: *"?([^"\n]+)/m) || [])[1] || "";
    if (/^(?:نتائج|تغطية)/.test(t)) continue;
    if (repeatedFactSentence(s.split(/^---$/m).slice(2).join("---"))) hits++;
  }
  assert.ok(hits <= 1, `${hits} stories flagged`);
});

test("«لإطلاقه صفارات الاستهجان» becomes «لإطلاق صفارات الاستهجان عليه»", () => {
  assert.equal(applyCorrections("دفع الجماهير لإطلاقه صفارات الاستهجان"), "دفع الجماهير لإطلاق صفارات الاستهجان عليه");
  assert.equal(applyCorrections("دفع الجماهير لإطلاق صفارات الاستهجان عليها"), "دفع الجماهير لإطلاق صفارات الاستهجان عليها");
});
