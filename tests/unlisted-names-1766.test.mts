import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildNamesGlossaryHint } from "../scripts/fightful-watcher.ts";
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
