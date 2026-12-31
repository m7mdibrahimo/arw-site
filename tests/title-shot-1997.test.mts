// INCIDENTS #1997 — "wants a shot at the title" went out as «طالب بحسابه على اللقب» (Kiyomiya / Naito).
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("a title shot is a chance, not an account", () => {
  assert.equal(applyCorrections("جاك موريس الذي طالب بحسابه على اللقب، بعد النزال"), "جاك موريس الذي طالب بفرصة على اللقب، بعد النزال");
  assert.equal(applyCorrections("وطالبت بحسابها على بطولة العالم"), "وطالبت بفرصة على بطولة العالم");
  const account = "نشر سي ام بانك صورة بحسابه على إنستغرام";
  assert.equal(applyCorrections(account), account);
});

test("«either challenge» needs no dual", () => {
  assert.equal(applyCorrections("ولم يرفض كيومييا أيا من التحديين."), "ولم يرفض كيومييا أي تحد.");
});
