import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, reviewCrewNamed } from "../scripts/news-qa.ts";

const src = "For the most part, the Wrestling Inc. crew thoroughly enjoyed this installment.";

test("a review says whose crew it is, once (#1847)", () => {
  assert.equal(reviewCrewNamed("رأى فريق العمل أن التوقيت لم يكن مناسبا. شعر فريق العمل بالملل.", src), "رأى فريق عمل موقع Wrestling Inc. أن التوقيت لم يكن مناسبا. شعر فريق العمل بالملل.");
  const named = "نشر موقع Wrestling Inc. رأيه، ويرى فريق العمل أن العرض جيد.";
  assert.equal(reviewCrewNamed(named, src), named);
  assert.equal(reviewCrewNamed("رأى فريق العمل أن العرض جيد.", "The production crew worked."), "رأى فريق العمل أن العرض جيد.");
  assert.equal(reviewCrewNamed("شكر ليفيسك فريق العمل على جهده.", src), "شكر ليفيسك فريق العمل على جهده.");
});

test("«AEW Dynamite Holiday Bash» is one show (#1847)", () => {
  assert.equal(applyCorrections("ضمن عرض Holiday Bash من عرض AEW Dynamite، وذلك"), "في عرض AEW Dynamite Holiday Bash، وذلك");
  assert.equal(applyCorrections("ضمن عرض Worlds End من تنظيم AEW"), "ضمن عرض Worlds End من تنظيم AEW");
});
