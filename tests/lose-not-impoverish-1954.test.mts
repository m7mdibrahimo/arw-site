// INCIDENTS #1954 — "I don't want to lose that hunger" published as «أفقر», "the risks he takes" as «يقدمها».
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("«أفقر» for lose and «يقدم المخاطر» for take risks are put right", () => {
  assert.equal(applyCorrections("ولا أريد أن أفقر ذلك الجوع والشغف بالحياة"), "ولا أريد أن أفقد ذلك الجوع والشغف بالحياة");
  assert.equal(applyCorrections("حتى لن يفقر اللقب"), "حتى لن يفقد اللقب");
  assert.equal(applyCorrections("بسبب المخاطر الكبيرة التي يقدمها طوال مسيرته"), "بسبب المخاطر الكبيرة التي يخوضها طوال مسيرته");
  assert.equal(applyCorrections("المخاطر التي تقدمها في الحلبة"), "المخاطر التي تخوضها في الحلبة");
  assert.equal(applyCorrections("التوقف عن تقديم تلك المخاطر"), "التوقف عن خوض تلك المخاطر");
});
test("sound sentences stay as they are", () => {
  for (const ok of ["لا يفتقر إلى الخبرة", "العروض الكبيرة التي يقدمها", "ولد في حي أفقر من غيره", "تقديم عرض مليء بالمخاطر"]) assert.equal(applyCorrections(ok), ok);
});
