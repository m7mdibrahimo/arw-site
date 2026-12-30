// INCIDENTS #1980 — «لم ينسجما», «ليهاجما», «ليقدما» were published: the dual lists did not know these verbs.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";

test("a dual of any verb after لم/لن/أن/كي/ل becomes the plural", () => {
  for (const [a, b] of [["لم ينسجما أبدا", "لم ينسجموا أبدا"], ["الفرصة ليهاجما زيلا فاتو", "الفرصة ليهاجموا زيلا فاتو"], ["قبل أن يتبادلا حوارا", "قبل أن يتبادلوا حوارا"], ["ليواصلا تألقهم", "ليواصلوا تألقهم"], ["دائما ليقدما أداء", "دائما ليقدموا أداء"]])
    assert.equal(applyCorrections(a), b);
});
test("names, pronouns and nouns stay", () => {
  for (const t of ["كي تاكيشيتا", "أن يوشيدا فاز", "أن تشامبا يستعد", "ليغريكا بالانضمام", "لم يهزمها", "لن يمنحنا", "ليزا وليتا", "أن تسجيلا جديدا", "لم يتحدثوا"]) assert.equal(applyCorrections(t), t);
});
