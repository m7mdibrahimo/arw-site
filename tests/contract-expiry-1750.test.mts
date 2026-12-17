import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("contract expiry, «الجماهير سيقولون» and «آخر حلقة، وشهد» are repaired (#1750)", () => {
  assert.equal(applyCorrections("لتجديد عقدها قبل انتهاء صلاحيته."), "لتجديد عقدها قبل انتهائه.");
  assert.equal(applyCorrections("«جماهير المصارعة سيقولون أي شيء»"), "«جماهير المصارعة ستقول أي شيء»");
  assert.equal(applyCorrections("كانت الجماهير يقولون إن"), "كانت الجماهير تقول إن");
  assert.equal(applyCorrections("وهذه آخر حلقة من العرض في عام 2026، وشهد التمهيد"), "وهذه آخر حلقة من العرض في عام 2026، وشهدت التمهيد");
  for (const s of ["جواز السفر قبل انتهاء صلاحيته", "المصارعون يقولون إن", "وهذه آخر حلقة في العام، وشهدت نزالا"]) assert.equal(applyCorrections(s), s);
});
