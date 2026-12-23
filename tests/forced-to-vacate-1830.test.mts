import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import nunjucks from "nunjucks";
import { applyCorrections } from "../scripts/news-qa.ts";

test("forced to vacate is «اضطرار», a disorder stays «اضطراب» (#1830)", () => {
  assert.equal(applyCorrections("بعد اضطراب ويل أوسبراي لتسليم اللقب بسبب الإصابة"), "بعد اضطرار ويل أوسبراي لتسليم اللقب بسبب الإصابة");
  assert.equal(applyCorrections("بالإعلان عن اضطرابه للتخلي عن حزام البطولة"), "بالإعلان عن اضطراره للتخلي عن حزام البطولة");
  for (const ok of ["يعانون من اضطراب تشوه الجسم", "حدث اضطراب في جدول الرحلات أدى إلى تأجيل العرض", "يعاني من اضطراب القلق"]) assert.equal(applyCorrections(ok), ok);
  assert.equal(applyCorrections("بعد معركة Casino Battle Royale"), "بعد نزال Casino Battle Royale");
});

test("a live page listed before its show never gets tomorrow's day in the sitemap (#1830)", () => {
  const src = fs.readFileSync("pages/sitemap.njk", "utf8");
  const block = src.slice(src.indexOf("{%- set today ="), src.indexOf("</urlset>"));
  const env = new nunjucks.Environment();
  env.addFilter("isoDay", (v: string) => new Date(v).toISOString().slice(0, 10));
  const days = (start: string) => [...env.renderString(block, { buildTime: "2026-12-23T13:00:00Z", liveIndex: [{ key: "x", start }], livePrograms: [{ key: "raw" }] }).matchAll(/<lastmod>([^<]*)/g)].map((m) => m[1]);
  assert.deepEqual(days("2026-12-24T01:00:00.000Z"), ["2026-12-23", "2026-12-23", "2026-12-23"]);
  assert.deepEqual(days("2026-12-21T01:00:00.000Z"), ["2026-12-21", "2026-12-21", "2026-12-21"]);
});
