import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle, applyCorrections } from "../scripts/news-qa.ts";

const body = "أضاف شادي إلناهاس وشما جديدا مستوحى من صديقته بطلة WWE للسيدات تيفاني ستراتون، حيث رسم شعارها على بطنه.";

test("a headline ending on a bare «في عرض WWE» is blocked (INCIDENTS #1583)", () => {
  const bad = "صديق تيفاني ستراتون شادي إلناهاس يوشم شعار WWE في عرض WWE";
  assert.ok(checkArticle(bad, body).some((i) => i.code === "title_vague_topic"));
  const good = "شادي إلناهاس صديق تيفاني ستراتون يرسم وشما لشعارها على بطنه";
  assert.ok(!checkArticle(good, body).some((i) => i.code === "title_vague_topic"));
  const named = "سامي زين يظهر في عرض WWE RAW";
  assert.ok(!checkArticle(named, "ظهر سامي زين في عرض WWE RAW يوم الاثنين أمام الجماهير.").some((i) => i.code === "title_vague_topic"));
});

test("Bronson Reed / Jermaine Haley / Osiris Griffin spellings are corrected (INCIDENTS #1583)", () => {
  assert.equal(applyCorrections("إصابة برون ريد قبل وفاته"), "إصابة برونسون ريد قبل وفاته");
  assert.equal(applyCorrections("النجم جيرمي هالي"), "النجم جيرمين هالي");
  assert.equal(applyCorrections("ديون لينوكس وأوسريس جريفين"), "ديون لينوكس وأوسيريس جريفين");
  assert.equal(applyCorrections("برون بريكر"), "برون بريكر");
});
