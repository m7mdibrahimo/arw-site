import { test } from "node:test";
import assert from "node:assert/strict";
import { titleVagueTopic } from "../scripts/news-qa.ts";

test("a «name: current status» headline with no news is vague (INCIDENTS #1594)", () => {
  assert.ok(titleVagueTopic("أوبا فيمي: الوضع الحالي لعودته إلى WWE وسط غيابه عن الشاشة"));
  assert.ok(titleVagueTopic("جوردين جريس: آخر المستجدات حول إصابتها"));
  assert.equal(titleVagueTopic("لا موعد ولا خطط لعودة أوبا فيمي إلى WWE حتى الآن"), null);
  assert.equal(titleVagueTopic("هانغمان بيدج: أحترم جون موكسلي وما قدمه في AEW رغم تحفظاتي أحيانا"), null);
  assert.equal(titleVagueTopic("كواليس عرض TNA Destination X: تطورات الإصابات ووصول النجوم في اللحظات الأخيرة وغياب آخرين"), null);
  assert.equal(titleVagueTopic("أوبا فيمي: الوضع الحالي لا يسمح بعودته قريبا"), null);
});
