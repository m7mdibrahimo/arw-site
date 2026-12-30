// INCIDENTS #1969 — «وفي مارس من نفس العام، ظهرت روزي … في مارس 2026»: the date was said twice in one sentence.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("a month said twice in one sentence is said once, with its year", () => {
  assert.equal(applyCorrections("وفي مارس من نفس العام، ظهرت روزي في عرض AEW Revolution في مارس 2026 ودخلت في مواجهة."), "وفي مارس 2026، ظهرت روزي في عرض AEW Revolution ودخلت في مواجهة.");
  for (const ok of ["وفي مارس من نفس العام، ظهرت روزي في عرض AEW Revolution.", "كشفت في فبراير من نفس العام أن نزالها الأخير في ديسمبر 2026.", "ظهرت في مارس من نفس العام. وعادت في مارس 2026."])
    assert.equal(applyCorrections(ok), ok);
});
