import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

// INCIDENTS #1780
test("an event name the source misspelt is written right", () => {
  assert.equal(applyCorrections("مثل حدث World Collide الأخير."), "مثل حدث Worlds Collide الأخير.");
  assert.equal(applyCorrections("مثل حدث Worlds Collide الأخير."), "مثل حدث Worlds Collide الأخير.");
});

test("«confused emotionally» is not translated word by word", () => {
  assert.equal(applyCorrections("سأكون مشوشا عاطفيا إذا توقفت عن حب هذا العمل."), "سأستغرب كثيرا إذا توقفت عن حب هذا العمل.");
});
