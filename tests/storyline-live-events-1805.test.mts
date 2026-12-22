import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

const fix = (s: string) => applyCorrections(s).replace(/\s+/g, " ").trim();

test("«storyline» is never «السيناريوية» (#1805)", () => {
  assert.equal(fix("مجرد جزء من قصته السيناريوية في WWE"), "مجرد جزء من قصته الحالية في WWE");
  assert.equal(fix("ضمن القصة السيناريوية بينهم"), "ضمن القصة بينهم");
});

test("«untelevised live events» are shows, dark matches stay matches (#1805)", () => {
  assert.equal(fix("عرض WWE Main Event والنزالات المباشرة غير المتلفزة"), "عرض WWE Main Event والعروض المباشرة غير المتلفزة");
  assert.equal(fix("خاض أحد النزالات غير المتلفزة"), "خاض أحد النزالات غير المتلفزة");
});
