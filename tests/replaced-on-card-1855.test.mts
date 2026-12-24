import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("a wrestler replaced on a card is written plainly (#1855)", () => {
  assert.equal(applyCorrections("وعوضت WWE المصارعة كيلاني جوردان مكانها في العرض"), "ووضعت WWE كيلاني جوردان مكانها في العرض");
  assert.equal(applyCorrections("وكانت فاكير مبرمجة في البداية لخوض نزال ثلاثي"), "وكان من المقرر في البداية مشاركة فاكير في نزال ثلاثي");
  assert.equal(applyCorrections("كان كودي رودز مبرمجا لخوض نزال"), "كان من المقرر مشاركة كودي رودز في نزال");
  assert.equal(applyCorrections("حيث تم استبعادها تماما من البطاقة"), "حيث تم استبعادها تماما من قائمة النزالات");
  assert.equal(applyCorrections("عوض الفريق خسارته السابقة"), "عوض الفريق خسارته السابقة");
});
