import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("a person verb takes «بطلة» not «بطولة» (#1588)", () => {
  assert.equal(
    applyCorrections("كان من المقرر أن تتحالف بطولة الولايات المتحدة للسيدات مع زميلاتها"),
    "كان من المقرر أن تتحالف بطلة الولايات المتحدة للسيدات مع زميلاتها",
  );
  // a tournament stays «بطولة»
  assert.equal(applyCorrections("تشارك بطولة الولايات المتحدة للسيدات"), "تشارك بطولة الولايات المتحدة للسيدات");
});
