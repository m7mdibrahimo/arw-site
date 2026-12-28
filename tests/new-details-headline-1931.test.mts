// INCIDENTS #1931: «تفاصيل جديدة حول …» hides the details; «inadvertently» belongs to the result, not the decision.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, titleVagueTopic } from "../scripts/news-qa.ts";

test("«تفاصيل جديدة حول …» is refused as a headline", () => {
  assert.ok(titleVagueTopic("تفاصيل جديدة حول انسحاب ويل أوسبراي من عرض NJPW Wrestle Kingdom 21"));
  assert.equal(titleVagueTopic("تقارير: ويل أوسبراي كان سيخسر بطولة AEW العالمية أمام ام جيه اف حتى لو لم يتعرض للإصابة"), null);
});

test("the decision was meant, its result was not", () => {
  assert.equal(applyCorrections("أدى هذا القرار غير المقصود إلى إصابته"), "أدى هذا القرار دون قصد إلى إصابته");
});
