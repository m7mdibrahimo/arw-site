import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1644: NXT TLC result stories of 2026-12-13.
test("a second «يذكر أن» in the same paragraph becomes «كما أن»", () => {
  assert.equal(
    applyCorrections("يذكر أن آخر ظهور له كان يوم الأول من ديسمبر. يذكر أن هيندريكس متزوج من ماكسين دوبري."),
    "يذكر أن آخر ظهور له كان يوم الأول من ديسمبر. كما أن هيندريكس متزوج من ماكسين دوبري.",
  );
  // one per paragraph stays
  assert.equal(applyCorrections("يذكر أن أ فاز.\n\nيذكر أن ب خسر."), "يذكر أن أ فاز.\n\nيذكر أن ب خسر.");
});

test("disease name and gender slips", () => {
  assert.equal(applyCorrections("إصابتها بمرض ثعلبة البقعية"), "إصابتها بمرض الثعلبة البقعية");
  assert.equal(applyCorrections("بمرض الثعلبة البقعية"), "بمرض الثعلبة البقعية");
  assert.equal(applyCorrections("رغم أنه منشأة مغلقة"), "رغم أنها منشأة مغلقة");
});

test("«استغل … الفرصة ويهاجما» takes لام التعليل", () => {
  assert.equal(applyCorrections("واستغل براد بايلور وريكي سموكس الفرصة ويهاجما زيلا فاتو"), "واستغل براد بايلور وريكي سموكس الفرصة ليهاجموا زيلا فاتو");
  assert.equal(applyCorrections("استغلت الفرصة وتمكنت من الفوز"), "استغلت الفرصة وتمكنت من الفوز");
});
