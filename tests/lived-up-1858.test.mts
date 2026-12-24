import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«lived up to the hype» is «ارتقى», not «ترقى» (#1858)", () => {
  assert.equal(applyCorrections("أستطيع الجزم بأنه قد ترقى إلى مستوى تلك التوقعات"), "أستطيع الجزم بأنه قد ارتقى إلى مستوى تلك التوقعات");
  for (const ok of ["العروض لا ترقى إلى مستوى التوقعات", "قال إنها قد ترقى إلى مستوى التوقعات", "بأنه قد ارتقى إلى مستوى التوقعات"]) {
    assert.equal(applyCorrections(ok), ok);
  }
});
