import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, dropRepeatedSentence } from "../scripts/news-qa.ts";

test("«مواجهتين جديدتين» becomes a plain plural, never «2 من المواجهات الجديدة» (#2039)", () => {
  for (const s of ["أعلن اتحاد AEW عن إقامة 2 من المواجهات الجديدة في العرض.", "أعلن اتحاد AEW عن إقامة مواجهتين جديدتين في العرض."])
    assert.equal(applyCorrections(s), "أعلن اتحاد AEW عن إقامة مواجهات جديدة في العرض.");
  assert.equal(applyCorrections("شارك في 2 من النزالات هذا الشهر."), "شارك في اثنين من النزالات هذا الشهر.");
  for (const s of ["نزال بنظام 2 من 3 سقطات.", "فاز في 12 من النزالات الكبيرة."]) assert.equal(applyCorrections(s), s);
});

test("«لم يطول» is «لم يطل», and the highest paid is «أجرا» (#2039)", () => {
  assert.equal(applyCorrections("لكن الاحتفال لم يطول كثيرا."), "لكن الاحتفال لم يطل كثيرا.");
  assert.equal(applyCorrections("لتصبح أعلى المصارعات أجورا في العالم."), "لتصبح أعلى المصارعات أجرا في العالم.");
  for (const s of ["لم يكونوا راضين.", "لم يحاول الهرب.", "لم يقولوا شيئا."]) assert.equal(applyCorrections(s), s);
});

test("a whole sentence told again later in the report goes, the first stays (#2039)", () => {
  const first = "وأعلنت مرسيدس موني توقيع عقد جديد لعدة سنوات مع AEW، وقالت إنه يجعلها المصارعة الأعلى أجرا.";
  const again = first.replace(/^و/, "كما ");
  const body = `${first} وبعدها هاجمهم فريق ديث رايدرز.\n\n🏆 **الفائز:** فريق ديث رايدرز\n\nوعاد كريس جيريكو إلى الحلبة. ${again}`;
  const want = body.replace(` ${again}`, "");
  assert.equal(dropRepeatedSentence(body), want);
  assert.equal(autoFix(body), want);
  assert.equal(dropRepeatedSentence(want), want);
});
