import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";

test("women champions take «هن», not «هم» (#1765)", () => {
  assert.equal(applyCorrections("أعربت حاملات لقب AEW العالمي للفرق للسيدات، هارلي كاميرون وكريس ستاتلاندر، عن حماستهم الكبيرة لإقامة العرض."),
    "أعربت حاملات لقب AEW العالمي للفرق للسيدات، هارلي كاميرون وكريس ستاتلاندر، عن حماستهن الكبيرة لإقامة العرض.");
  assert.equal(applyCorrections("تستعد بطلات الفرق حاليا للدفاع عن لقبهم أمام ذا براولنج بيردز."), "تستعد بطلات الفرق حاليا للدفاع عن لقبهن أمام ذا براولنج بيردز.");
  assert.equal(applyCorrections("قد استعدن لقب WWE للفرق للسيدات بعد فوزهم على ميتشين وبي فاب."), "قد استعدن لقب WWE للفرق للسيدات بعد فوزهن على ميتشين وبي فاب.");
});

test("men's teams and other people in the sentence stay as they are (#1765)", () => {
  for (const s of [
    "تحدث أبطال الفرق عن لقبهم قبل العرض.",
    "تواجه بطلات الفرق خصومهن ضد فريق تحدث عن لقبهم السابق.",
    "فاز فريق ذا يانغ باكس بعد فوزهم في التصفيات.",
  ]) assert.equal(applyCorrections(s), s);
});
