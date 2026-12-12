import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle } from "../scripts/news-qa.ts";

const body = "أصبح مانس وارنر وزوجته ستيف دي لاندر رسميا ضمن قائمة مصارعي اتحاد AEW، وذلك بعقود جديدة تمتد حتى عام 2027 بعد رحيلهم عن اتحاد TNA في مارس الماضي.";
const codes = (title: string) => checkArticle(title, body, []).map(i => i.code);

test("#1629 a headline that counts unnamed wrestlers («مصارعين اثنين») is blocked", () => {
  assert.ok(codes("تعاقد مصارعين اثنين مع AEW بعد رحيلهم عن TNA").includes("unnamed_person_title"));
  assert.ok(codes("اتحاد AEW يضم نجوم ثلاثة من TNA").includes("unnamed_person_title"));
  assert.ok(!codes("AEW تضم مانس وارنر وزوجته ستيف دي لاندر رسميا بعد رحيلهم عن TNA").includes("unnamed_person_title"));
});
