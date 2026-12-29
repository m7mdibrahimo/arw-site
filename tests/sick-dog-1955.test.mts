// INCIDENTS #1955 — Ryback's sick dog published as «كلبته المرضعة» (his nursing dog).
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("a dog he cares for is sick, not nursing", () => {
  assert.equal(applyCorrections("ترك الحلبة للاهتمام بكلبته المرضعة وتطوير مشروعه"), "ترك الحلبة للاهتمام بكلبته المريضة وتطوير مشروعه");
  for (const ok of ["تحدثت عن الأم المرضعة", "للعناية بكلبته صوفي"]) assert.equal(applyCorrections(ok), ok);
});
