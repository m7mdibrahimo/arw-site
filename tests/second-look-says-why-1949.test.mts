// INCIDENTS #1949 — «0/4 corrected» with no word on what was refused; and «كازويوكي أوكادا» for Kazuchika Okada.
import test from "node:test";
import assert from "node:assert/strict";
import { notMade } from "../scripts/second-look";
import { applyCorrections } from "../scripts/news-qa";

test("a correction that was not made is named in the log with its reason", () => {
  const e = { field: "body", find: "قديم", replace: "جديد", reason: "سبب" } as any;
  assert.equal(notMade([e], "held"), "\n    held: «قديم» → «جديد» (سبب)");
  assert.equal(notMade([], "held"), "");
});
test("Okada is Kazuchika; Fujita stays Kazuyuki", () => {
  assert.equal(applyCorrections("فاز على كازويوكي أوكادا في النهائي"), "فاز على كازوتشيكا أوكادا في النهائي");
  assert.equal(applyCorrections("كازويوكي فوجيتا"), "كازويوكي فوجيتا");
});
