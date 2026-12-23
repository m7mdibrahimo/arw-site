import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, keepHeadlineDoubt } from "../scripts/news-qa.ts";

test("«Appears to Have Scrapped» keeps its doubt when the title opens with a noun (#1822)", () => {
  const raw = "WWE Appears to Have Scrapped Becky Lynch and Jessika Carr Storyline After Months of Build";
  const title = "إلغاء قصة عداوة بيكي لينش والحكم جيسيكا كار في WWE بعد أشهر من التمهيد";
  assert.equal(keepHeadlineDoubt(title, raw), `تقارير: ${title}`);
  assert.equal(keepHeadlineDoubt(title, "WWE Scraps Becky Lynch and Jessika Carr Storyline"), title);
  const kept = "يبدو أن WWE ألغى قصة بيكي لينش والحكم جيسيكا كار";
  assert.equal(keepHeadlineDoubt(kept, raw), kept);
});

test("a referee is «الحكم», wisdom stays (#1822)", () => {
  assert.equal(applyCorrections("وطالبت بوقف الحكمة بعد خسارتها"), "وطالبت بوقف الحكم بعد خسارتها");
  assert.equal(applyCorrections("تواصل عملها كحكمة، دون تأكيد"), "تواصل عملها كحكم، دون تأكيد");
  assert.equal(applyCorrections("تعلم الحكمة من والده"), "تعلم الحكمة من والده");
  assert.equal(applyCorrections("إلى صف شخصيات محبوبي الجماهير"), "إلى صف محبوبي الجماهير");
});
