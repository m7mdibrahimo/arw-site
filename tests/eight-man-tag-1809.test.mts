import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

const fix = (s: string) => applyCorrections(s).replace(/\s+/g, " ").trim();

test("an eight-man tag match is not «eight teams» (#1809)", () => {
  assert.equal(fix("فوز فريق ذا 946 في نزال الفرق الثماني ضد فريق لوس أمريكانوس"), "فوز فريق ذا 946 في نزال فرق من ثمانية مصارعين ضد فريق لوس أمريكانوس");
  assert.equal(fix("المواجهة الأولى: نزال فرق ثماني"), "المواجهة الأولى: نزال فرق ثماني");
});
