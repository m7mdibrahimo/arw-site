// INCIDENTS #1997 — "wants a shot at the title" went out as «طالب بحسابه على اللقب» (Kiyomiya / Naito).
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { editLeavesRelativeBare, editRepeatsWords } from "../scripts/editorial";

test("a title shot is a chance, not an account", () => {
  assert.equal(applyCorrections("جاك موريس الذي طالب بحسابه على اللقب، بعد النزال"), "جاك موريس الذي طالب بفرصة على اللقب، بعد النزال");
  assert.equal(applyCorrections("وطالبت بحسابها على بطولة العالم"), "وطالبت بفرصة على بطولة العالم");
  const account = "نشر سي ام بانك صورة بحسابه على إنستغرام";
  assert.equal(applyCorrections(account), account);
});

test("«either challenge» needs no dual", () => {
  assert.equal(applyCorrections("ولم يرفض كيومييا أيا من التحديين."), "ولم يرفض كيومييا أي تحد.");
});

test("a correction may not lose the verb of its sentence", () => {
  const body = "شهد ما بعد النزال ظهور العائد جاك موريس الذي طالب بحسابه على اللقب، بالإضافة إلى ظهور كوغا.";
  assert.equal(editRepeatsWords("طالب بحسابه على اللقب", "بفرصة المنافسة على اللقب", body), true); // so it is asked for again
  assert.equal(editLeavesRelativeBare("طالب بحسابه على اللقب", "طالب بفرصة على اللقب", body), false);
  assert.equal(editLeavesRelativeBare("طالب بحسابه", "بدأ يطالب بفرصة", body), false);
  assert.equal(editLeavesRelativeBare("بالإضافة إلى", "في", body), false);
});
