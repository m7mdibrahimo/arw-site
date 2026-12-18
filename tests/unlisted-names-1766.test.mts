import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildNamesGlossaryHint, CHECK_FILES, checksVersion, retryWaitMinutes } from "../scripts/fightful-watcher.ts";
import { wrestlerNotInSource } from "../scripts/news-qa.ts";

const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
const src = "AAA's Aerostar & Dinamico Set For TNA Tapings";

test("Aerostar and Dinamico reach the prompt with their Arabic names (#1766)", () => {
  const hint = buildNamesGlossaryHint(src);
  assert.match(hint, /Aerostar = إيروستار/);
  assert.match(hint, /Dinamico = ديناميكو/);
  assert.deepEqual(wrestlerNotInSource("إيروستار وديناميكو يشاركان في تسجيلات TNA. ينافس إيروستار وديناميكو هناك.", src, names), []);
});

test("a name in no list is transliterated, never swapped for another wrestler (#1766)", () => {
  assert.match(buildNamesGlossaryHint("Zzyzx Quorble signs a new deal"), /ممنوع منعا باتا استبداله باسم مصارع آخر/);
  assert.match(buildNamesGlossaryHint(src), /ممنوع منعا باتا استبداله باسم مصارع آخر/);
  assert.equal(buildNamesGlossaryHint(""), "");
});

test("a name added to the glossary brings a refused story back within 45 minutes (#1766)", () => {
  assert.ok(CHECK_FILES.includes("scripts/wrestler-names.json") && CHECK_FILES.includes("editorial/corrections.json"));
  assert.match(checksVersion(), /^[0-9a-f]{10}$/);
  const at = "2026-12-18T12:00:00.000Z";
  const note = { reason: "المراجعة رفضته: اسم", retry: true, at, tries: 7, lastTry: at, checks: "c69c890d5a" };
  const later = Date.parse(at) + 46 * 60_000;
  assert.equal(retryWaitMinutes(note, false, later, checksVersion()), 0);
  assert.ok(retryWaitMinutes(note, false, later, "c69c890d5a") > 300);
});
