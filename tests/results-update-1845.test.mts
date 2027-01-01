import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyCorrections } from "../scripts/news-qa.ts";
import { publishedReportHint } from "../scripts/fightful-watcher.ts";
import { decideLiveUpdate, liveBaseline } from "../scripts/live-results-updater.ts";

const read = (f: string) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("a live results update is written on top of the published report (#1845)", () => {
  const hint = publishedReportHint("في الساعة الأولى، ظهر ام جيه اف.\n");
  assert.ok(hint.includes("في الساعة الأولى، ظهر ام جيه اف."));
  assert.match(hint, /ممنوع اختصار التقرير/);
  assert.equal(publishedReportHint(" "), "");
  const src = read("scripts/fightful-watcher.ts");
  assert.ok(src.includes("${publishedReportHint(publishedBody)}"));
  assert.ok(src.includes("isUpdate, postUrl, publishedBody, refusedReason,"));
});

test("the updater never reads Fightful's 30-minute-old copy (#1845)", () => {
  const urls = read("scripts/live-results-updater.ts").match(/https:\/\/www\.fightful\.com\/wp-json[^`]*`/g) || [];
  assert.equal(urls.length, 2);
  for (const u of urls) assert.match(u, /_cb=\$\{Date\.now\(\)\}/);
});

test("a report completed by hand is not rewritten from the same source (#1845)", () => {
  const now = 1_000_000_000_000;
  const saved = { lastSeenHash: "old", lastChangeAt: 0, generatedHash: "old", generatedResults: 5, generatedLength: 2388, lastRegenAt: 0, rewrites: 0 };
  const full = { hash: "full", results: 8, length: 3074 };
  assert.equal(decideLiveUpdate(liveBaseline(saved, 5, full, now), full, now).rewrite, true);
  assert.equal(decideLiveUpdate(liveBaseline(saved, 8, full, now), full, now).reason, "unchanged");
  assert.equal(liveBaseline(saved, 5, full, now), saved);
});

test("wording of the Collision, London and New Year's Smash stories (#1845)", () => {
  for (const [bad, good] of [
    ["عرض AEW في لندن يوم 10 فبراير يحمل علامة Grand Slam التجارية", "عرض AEW في لندن يوم 10 فبراير يحمل اسم Grand Slam"],
    ["بطولة AEW العالمية، التي يحملها حاليا إما ام جيه اف أو كونوسوكي تاكيشيتا", "بطولة AEW العالمية، التي سيحملها وقتها إما ام جيه اف أو كونوسوكي تاكيشيتا"],
    ["نزال ثلاثي لفريق ديث رايدرز", "نزال فرق سداسي لفريق ديث رايدرز"],
    ["يظهر الفريق في عرض كلامي أمام الجماهير", "يظهر الفريق في فقرة كلامية أمام الجماهير"],
  ]) assert.equal(applyCorrections(bad), good);
  assert.equal(applyCorrections("نزال ثلاثي يجمع بين نيك واين وواردلو"), "نزال ثلاثي يجمع بين نيك واين وواردلو");
  assert.equal(applyCorrections("سجلت الشركة علامة WWE التجارية"), "سجلت الشركة علامة WWE التجارية");
});
