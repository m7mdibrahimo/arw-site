import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { wrestlerNotInSource } from "../scripts/news-qa.ts";

const names = JSON.parse(fs.readFileSync(new URL("../scripts/wrestler-names.json", import.meta.url), "utf8"));
const pad = " D-Von Dudley opened up about the farewell of his team against the Hardys at TNA Bound for Glory and admitted that they wanted more legendary teams in the match, but the contracts of other wrestlers got in the way of that plan.";
const body = "قال ديفون إنه أراد مشاركة آدم كوبلاند وكريستيان كيج في النزال. وأضاف أن عقد آدم كوبلاند وكريستيان كيج مع AEW منع ذلك.";

test("Edge and Christian are Adam Copeland and Christian Cage (INCIDENTS #2017)", () => {
  for (const s of ["They hoped to reunite with Edge and Christian.", "Edge & Christian were tied to AEW contracts.", "Christian and Edge made the TLC matches popular."])
    assert.deepEqual(wrestlerNotInSource(body, s + pad, names), [], s);
});

test("the two men are still refused when the source names neither", () => {
  for (const s of ["He stood on the edge of the ring.", "It happened at Over the Edge.", "He is a devout Christian."]) {
    const found = wrestlerNotInSource(body, s + pad, names);
    assert.ok(found.includes("Adam Copeland") && found.includes("Christian Cage"), s);
  }
});
