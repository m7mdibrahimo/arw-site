import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle, titleWatchInfoMissing, BLOCKING_QA_CODES } from "../scripts/news-qa.ts";

const title = "دليل عرض WWE WrestlePalooza 2026: النزالات المؤكدة وموعد الانطلاق وكيفية المشاهدة";

test("a watch guide headline needs the hour and the platform in the text (INCIDENTS #1627)", () => {
  const body = "يقام عرض WWE WrestlePalooza الليلة في مدينة بيرث.\n\nيشهد العرض نزالا على بطولة WWE بين سامي زين وكيفن أوينز.";
  assert.deepEqual(titleWatchInfoMissing(title, body), ["موعد الانطلاق", "كيفية المشاهدة"]);
  assert.ok(checkArticle(title, body).some(i => i.code === "title_watch_info_missing"));
  assert.ok(BLOCKING_QA_CODES.includes("title_watch_info_missing"));
});

test("a watch guide that gives the hour and the platform passes", () => {
  const body = "يقام العرض الليلة.\n\nيبدأ العرض في الساعة السابعة صباحا بتوقيت شرق أمريكا، ويمكن متابعته عبر منصة Netflix.";
  assert.deepEqual(titleWatchInfoMissing(title, body), []);
  assert.deepEqual(titleWatchInfoMissing("فوز سامي زين ببطولة WWE", "خبر قصير."), []);
});
