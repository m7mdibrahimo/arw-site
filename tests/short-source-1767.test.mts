import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArticle, shortSourceAllowsShortBody } from "../scripts/news-qa.ts";

const tweet = "BREAKING: Two Lucha Libre AAA Worldwide stars – Aerostar and Dinamico – will compete at the #TNAiMPACT events in El Paso, Texas on Friday & Saturday, December 18-19, at the El Paso County Coliseum. MORE: https://tnawrestling.com/news/aerostar-dinamico";
const src = `AAA's Aerostar & Dinamico Set For TNA Tapings\nTwo AAA talents are set for the tapings.\nTNA Wrestling made the announcement that Lucha Libre AAA's Aerostar and Dinamico are set for their television tapings at the El Paso County Coliseum in El Paso, Texas.\n"${tweet}"\n${tweet} — TNA Wrestling (@ThisIsTNA) December 17, 2026\nTo directly support us and our continuing breaking news, interviews, and the like, subscribe to FightfulSelect.com.`;
const body = "أعلن اتحاد TNA رسميا عن مشاركة ثنائي اتحاد AAA، إيروستار وديناميكو، في تسجيلات عروضه التلفزيونية.\n\nتقام التسجيلات يومي الجمعة والسبت 18 و19 ديسمبر في صالة إل باسو كاونتي كوليسيوم بمدينة إل باسو في ولاية تكساس.";

test("a faithful story of a two-sentence announcement may be short (#1767)", () => {
  assert.ok(checkArticle("إيروستار وديناميكو من AAA يشاركان في تسجيلات عروض TNA", body).some(i => i.code === "body_too_short"));
  assert.equal(shortSourceAllowsShortBody(body, src), true);
});

test("an empty or one-line body, or a short story of a long source, is still refused (#1767)", () => {
  assert.equal(shortSourceAllowsShortBody("", src), false);
  assert.equal(shortSourceAllowsShortBody("أعلن اتحاد TNA مشاركة إيروستار وديناميكو في عروضه.", src), false);
  const long = Array.from({ length: 120 }, (_, i) => "word" + String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26))).join(" ");
  assert.equal(shortSourceAllowsShortBody(body, long), false);
  assert.equal(shortSourceAllowsShortBody(body, ""), false);
});
