import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle } from "../scripts/news-qa.ts";

const codes = (body: string) => checkArticle("إيدي كينغستون يتحدث عن سي ام بانك", body).map((i) => i.code);

test("an old event is not the date of today's words (#1871)", () => {
  assert.ok(codes("ومنذ رحيل بانك إلى WWE في عام 2023، أكد كينغستون أنه لا يسعى للصلح.").includes("since_event_said"));
  assert.ok(!codes("ورحل بانك عن AEW في عام 2023 وعاد إلى WWE. وقال كينغستون إن أمره لا يهمه.").includes("since_event_said"));
  assert.ok(!codes("ومنذ رحيل بانك في عام 2023، لم يظهر في عروض AEW.").includes("since_event_said"));
});
