import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("«as a fan» and «punishment» in a wrestler's own words (#1854)", () => {
  assert.equal(applyCorrections("أسرني هذا الأسلوب تماما كمنسجم مع العروض"), "أسرني هذا الأسلوب كمشجع");
  assert.equal(applyCorrections("وعلي تجهيز جسدي للعقوبات التي أفرضها عليه"), "وعلي تجهيز جسدي للضرر الذي سألحقه به");
  assert.equal(applyCorrections("العقوبات التي فرضها الاتحاد عليه"), "العقوبات التي فرضها الاتحاد عليه");
});
