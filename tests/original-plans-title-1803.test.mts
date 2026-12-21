import { test } from "node:test";
import assert from "node:assert/strict";
import { fixMostOfYearAsWhole, titleVagueTopic } from "../scripts/news-qa.ts";

test("«original plans for» without the plan is a vague headline (#1803)", () => {
  assert.ok(titleVagueTopic("خطط WWE الأصلية لفترة احتفاظ آيو سكاي ببطولة القارات للسيدات"));
  assert.ok(titleVagueTopic("الخطط المحتملة لنزال مرسيدس موني في عرض AEW Worlds End"));
  assert.ok(titleVagueTopic("الخطط الأصلية لنزال فريق الولايات المتحدة ضد فريق المكسيك في عرض WWE Survivor Series 2026"));
  assert.equal(titleVagueTopic("خطط ذا روك الأصلية لعرض WWE Survivor Series انهارت في اللحظة الأخيرة"), null);
  assert.equal(titleVagueTopic("خطط مايا وورلد لأمسية الأربعاء: الفوز ببطولة TBS ولعب GTA 6"), null);
  assert.equal(titleVagueTopic("WWE كان يخطط لاستمرار آيو سكاي بطلة القارات للسيدات حتى عرض WrestleMania 43"), null);
});

test("«the majority of 2027» is not the whole year (#1803)", () => {
  const bad = "ومن المتوقع أن تغيب طوال عام 2027.";
  assert.equal(fixMostOfYearAsWhole(bad, "SKY isn't expected to wrestle for the majority of 2027"), "ومن المتوقع أن تغيب معظم عام 2027.");
  assert.equal(fixMostOfYearAsWhole(bad, "She will miss all of 2027."), bad);
  assert.equal(fixMostOfYearAsWhole(bad, "She missed most of 2026 and is out in 2027."), bad);
});
