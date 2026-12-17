import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

const fix = (s: string) => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };

test("literal translations and the clipped «فورا» are repaired (#1746)", () => {
  assert.equal(fix("وعبارة «في ذكرى حب جيرمين هالي»."), "وعبارة «في ذكرى الراحل الحبيب جيرمين هالي».");
  assert.equal(fix("عبر شق حنجري أجري يوم الأربعاء"), "عبر فتحة في القصبة الهوائية أجريت يوم الأربعاء");
  assert.equal(fix("ونأمل إيقاف التهدئة قريبا"), "ونأمل إيقاف التخدير قريبا");
  assert.equal(fix("مما دفعها فور إلى رد فعل حاد"), "مما دفعها فورا إلى رد فعل حاد");
  assert.equal(fix("تلك الشجار الدموية"), "تلك الشجارات الدموية");
});

test("correct phrases stay as they are (#1746)", () => {
  for (const s of ["على الفور إلى الحلبة", "فور وصوله إلى الحلبة", "غادر فورا إلى المستشفى", "في ذكرى رحيل إيدي غيريرو"]) assert.equal(fix(s), s);
});
