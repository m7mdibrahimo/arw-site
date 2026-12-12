import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1636: Royce Keys / Jaida Parker broken in the Punk–Rollins story; a stray «و» between a title and Bischoff.
test("Royce Keys and Jaida Parker keep their glossary spelling", () => {
  assert.equal(applyCorrections("مما سمح لويس كيز بضرب رولينز"), "مما سمح لرويس كيز بضرب رولينز");
  assert.equal(applyCorrections("قامت جايد باركر بتشتيت الحكم"), "قامت جايدا باركر بتشتيت الحكم");
});
test("no «و» between a title and the person it describes", () => {
  assert.equal(applyCorrections("التي يوجهها أسطورة إدارة المصارعة وإيريك بيشوف إلى اتحاد AEW"), "التي يوجهها أسطورة إدارة المصارعة إيريك بيشوف إلى اتحاد AEW");
  assert.equal(applyCorrections("انتقد توني خان وإيريك بيشوف"), "انتقد توني خان وإيريك بيشوف");
});
