// INCIDENTS #1911: «كانا يتشاجران», «الثنائي أعلنا», «في مبنيين منفصلين» refused three stories in every try.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, autoFix, checkArticle } from "../scripts/news-qa.ts";

const corr = (s: string): string => { const r: any = applyCorrections(s); return typeof r === "string" ? r : r.text; };
const fix = (s: string) => corr(autoFix(corr(s)));

test("the duals that refused the Evans, Blanchard and Raven stories are repaired before the check", () => {
  for (const [s, want] of [
    ["سي ام بانك وسيث رولينز كانا يتشاجران طوال الفترة الماضية وتحولا فجأة إلى أصدقاء مقربين.", "كانوا يتشاجرون طوال الفترة الماضية وتحولوا فجأة إلى"],
    ["بانك ورولينز كانا يلتقيان كل أسبوع.", "كانوا يلتقون كل أسبوع"],
    ["خاض الثنائي نزالا في عرض Wrestlepalooza وتلقيا الهزيمة.", "وتلقوا الهزيمة"],
    ["يذكر أن الثنائي أعلنا خطوبتهم في الأول من يناير 2026.", "الثنائي أعلن خطوبتهم"],
    ["حيث تبلغا بالزواج في أغسطس 2020", "حيث تزوجوا في أغسطس"],
    ["قبل أن يتقاطعا مجددا في الأحداث الأخيرة", "أن يتقاطعوا مجددا"],
    ["لخداع الموظفين في مبنيين منفصلين للاتحاد", "في أكثر من مبنى للاتحاد"],
    ["كان للمكاتب والاستديوهات مبنيان منفصلان.", "أكثر من مبنى."],
    ["اتصل بأحد المبنيين ليخبرهم", "بأحد المباني"],
    ["إيهام العاملين في كلا المكانين بأنه في المكان الآخر", "في المكان الأول والثاني بأنه"],
  ]) {
    const out = fix(s);
    assert.ok(out.includes(want), out);
    assert.equal(fix(out), out);
    const issues = checkArticle("خبر عن مصارع في WWE", out);
    assert.ok(!issues.some(i => /^dual_/.test(i.code)), JSON.stringify(issues));
  }
});

test("«we announced» and a noun «a turn» stay", () => {
  for (const s of ["قال: «نحن أعلنا الخبر أمس»", "شهدت القصة صراعا وتحولا إلى الأفضل", "وجد مكانا يتدرب فيه"]) assert.equal(fix(s), s);
});
