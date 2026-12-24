import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("move names are written by sound, and a Sharpshooter is a submission (#1846)", () => {
  assert.equal(applyCorrections("ونفذ عليه حركة فروج سبلاش، ثم حركة 450 درجة في وسط الحلبة"), "ونفذ عليه حركة فروغ سبلاش، ثم حركة 450 سبلاش في وسط الحلبة");
  assert.equal(applyCorrections("تفادى حركة صعود النجوم وسبقها بتثبيت بحركة شاربسووتر مع تبقي دقيقة"), "تفادى حركة شوتينغ ستار برس وسبقها بحركة الإخضاع شاربشوتر مع تبقي دقيقة");
  assert.equal(applyCorrections("شهد العرض صعود النجوم الشباب"), "شهد العرض صعود النجوم الشباب");
});

test("a time limit draw, and «seven seconds» said simply (#1846)", () => {
  assert.equal(applyCorrections("وتذكيره بتعادلهم لمدة 20 دقيقة"), "وتذكيره بتعادلهم بعد انتهاء وقت النزال المحدد بـ20 دقيقة");
  assert.equal(applyCorrections("مع تبقي سبع ثوان معدودات"), "مع تبقي سبع ثوان فقط");
  assert.equal(applyCorrections("خلال دقائق معدودة"), "خلال دقائق معدودة");
});
