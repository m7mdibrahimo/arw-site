import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle } from "../scripts/news-qa.ts";
import { dualThingsToPlural, repairWording } from "../scripts/editorial.ts";

const duals = (body: string) => checkArticle("عنوان", body, [], { now: new Date() }).filter((i) => /^dual/.test(i.code)).map((i) => i.excerpt);

test("«فريقين مألوفين» is repaired even when the model gives nothing (INCIDENTS #2015)", async () => {
  const body = "تضمنت خططهم الأصلية مشاركة فريقين مألوفين لجعل الوداع أضخم.";
  assert.equal(duals(body).length, 1);
  const { article } = await repairWording({ title: "عنوان", body, tags: [] } as any, ["dual_noun", "dual_form"], "two familiar teams", async () => null);
  assert.equal(article.body, "تضمنت خططهم الأصلية مشاركة اثنين من الفرق المألوفة لجعل الوداع أضخم.");
  assert.deepEqual(duals(article.body), []);
});

test("one prefix, no adjective, two adjectives, «آخرين»", () => {
  assert.equal(dualThingsToPlural("فاز بلقبين في عام واحد."), "فاز باثنين من الألقاب في عام واحد.");
  assert.equal(dualThingsToPlural("واجهوا فريقين قويين جديدين."), "واجهوا اثنين من الفرق القوية الجديدة.");
  assert.equal(dualThingsToPlural("مع فريقين آخرين."), "مع اثنين من الفرق الأخرى.");
});

test("what is not an indefinite dual thing stays", () => {
  for (const s of ["الخلاف بين الفريقين مستمر.", "مع مصارعين مألوفين.", "نزال هذين فريقين.", "فريق مألوف بين الجماهير."]) assert.equal(dualThingsToPlural(s), s);
  assert.equal(dualThingsToPlural("واجهوا فريقين بين الجماهير."), "واجهوا اثنين من الفرق بين الجماهير.");
});
