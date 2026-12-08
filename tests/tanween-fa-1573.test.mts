import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { checkArticle, BLOCKING_QA_CODES, RETRYABLE_QA_CODES, applyCorrections } from "../scripts/news-qa.ts";
const require = createRequire(import.meta.url);
const { repairTanweenFa, findTanweenFa } = require("../lib/tanween-fa.cjs");

// INCIDENTS #1573: the Tyson Kidd story went live with «عشرين عامفا … مسارفا مختلففا تمامفا … موضحفا … فورفا».
const BAD = "قضى تايسون كيد عشرين عامفا في العمل مع WWE، لكن مسيرته كادت تتخذ مسارفا مختلففا تمامفا، موضحفا أنه وافق فورفا.";

test("«فا» written for the tanween is repaired", () => {
  assert.equal(repairTanweenFa(BAD), "قضى تايسون كيد عشرين عاما في العمل مع WWE، لكن مسيرته كادت تتخذ مسارا مختلفا تماما، موضحا أنه وافق فورا.");
});

test("a story that still has it is blocked", () => {
  const issues = checkArticle("تايسون كيد فكر في الانضمام إلى TNA", BAD);
  assert.ok(issues.some(i => i.code === "tanween_fa"));
  assert.ok(BLOCKING_QA_CODES.includes("tanween_fa"));
  assert.ok(RETRYABLE_QA_CODES.includes("tanween_fa"));
});

test("real words ending in «فا» are left alone", () => {
  const ok = "وقف موقفا مختلفا واصفا الأمر، كاشفا عن هدفا … ومعترفا ومضيفا أن سيلفا وإيفا وألفا وخلفا ظلوا محترفا.";
  assert.deepEqual(findTanweenFa(ok), []);
  assert.equal(repairTanweenFa(ok), ok);
});

test("no published story trips it", () => {
  for (const d of ["content/news", "content/shows", "content/nostalgia"]) {
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) if (f.endsWith(".md")) assert.deepEqual(findTanweenFa(fs.readFileSync(`${d}/${f}`, "utf8")), [], f);
  }
});

test("round 2026-12-09 corrections", () => {
  assert.equal(applyCorrections("وبدو أنه أبعد"), "وبدا أنه أبعد");
  assert.equal(applyCorrections("يرفعون قبضانهم"), "يرفعون قبضاتهم");
  assert.equal(applyCorrections("لن يخطو قدمه أبدا"), "لن تطأ قدمه أبدا");
});

// INCIDENTS #1573: /live/raw-30-11-2026/ and /live/smackdown-27-11-2026/ sat «unknown to Google» 9–11 days with only the sitemap.
test("a show's live page gets the direct notice to Google, the program's live page keeps the sitemap", async () => {
  const { indexingCandidates, stuckLibraryPages } = await import("../scripts/seo-new-shows.ts");
  assert.deepEqual(indexingCandidates([
    "https://arab-wrestling.com/live/raw-30-11-2026/",
    "https://arab-wrestling.com/live/raw/",
    "https://arab-wrestling.com/live/",
  ]), ["https://arab-wrestling.com/live/raw-30-11-2026/"]);
  const now = Date.parse("2026-12-08T22:00:00Z");
  const pages: any = {
    "https://arab-wrestling.com/live/raw-30-11-2026/": { firstSeen: "2026-11-29T14:52:47Z", inspected: "2026-12-08T18:21:46Z", crawledAt: "" },
    "https://arab-wrestling.com/live/raw/": { firstSeen: "2026-11-25T14:52:47Z", inspected: "2026-12-08T18:21:46Z", crawledAt: "" },
  };
  assert.deepEqual(stuckLibraryPages(pages, now), ["https://arab-wrestling.com/live/raw-30-11-2026/"]);
});
