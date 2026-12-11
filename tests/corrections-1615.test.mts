import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1615: «هوجيته» و«ليوضجا» و«Wrestleapalooza» وصلوا للموقع.
test("letter typos «هوجيته/ليوضجا» and «Wrestleapalooza» are fixed", () => {
  assert.equal(applyCorrections("ليقوم الملثم بالكشف عن هوجيته"), "ليقوم الملثم بالكشف عن هويته");
  assert.equal(applyCorrections("وجها لوجه ليوضجا مدى أهمية البطولة"), "وجها لوجه ليوضحا مدى أهمية البطولة");
  assert.equal(applyCorrections("خلال عرض Wrestleapalooza التمهيدي"), "خلال عرض WrestlePalooza التمهيدي");
});
