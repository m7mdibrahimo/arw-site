import { test } from "node:test";
import assert from "node:assert/strict";
import { titleVagueTopic, applyCorrections } from "../scripts/news-qa.ts";

test("«تفاصيل كواليس …» hides the news (#1873)", () => {
  assert.ok(titleVagueTopic("تفاصيل كواليس WWE وردود الفعل على أزمة لاهيدرا وستيفاني فاكير"));
  assert.ok(titleVagueTopic("تفاصيل كواليس احتمالية توسيع نطاق عرض Royal Rumble 2027 في WWE"));
  assert.equal(titleVagueTopic("مقربون من ستيفاني فاكير داخل WWE يعترضون على الاستعانة بلاهيدرا"), null);
  assert.equal(titleVagueTopic("ديف ميلتزر: نزالات عرض Royal Rumble 2027 ستبقى بثلاثين مصارعا"), null);
});

test("«لم يعد كون» and «قتل الإناث» (#1873)", () => {
  assert.equal(applyCorrections("مرجحا أن الأمر لم يعد كون سوء تنسيق"), "مرجحا أن الأمر لم يكن أكثر من سوء تنسيق");
  assert.equal(applyCorrections("لم يعد كونه بطلا كافيا"), "لم يعد كونه بطلا كافيا");
  assert.equal(applyCorrections("بتهمة الشروع في قتل الإناث والعنف الأسري"), "بتهمة الشروع في القتل والعنف الأسري");
});
