import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1647: CMLL Sábado De Coliseo results of 2026-12-13.
test("«2/3 Falls» is written in Arabic", () => {
  assert.equal(applyCorrections("**المواجهة الثانية: نزال 2/3 Falls**"), "**المواجهة الثانية: نزال بنظام 2 من 3 سقطات**");
  assert.equal(applyCorrections("نزال فرق Best Two Out Of Three Falls Match"), "نزال فرق بنظام 2 من 3 سقطات");
  assert.equal(applyCorrections("نزال Falls Count Anywhere"), "نزال Falls Count Anywhere");
});
