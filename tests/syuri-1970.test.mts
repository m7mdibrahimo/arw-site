// INCIDENTS #1970 — Syuri published as «سيوري», «سوري» (a Syrian) and «شوري».
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa";
import { applyNamesGlossary } from "../scripts/fightful-watcher";

test("Syuri has one Arabic name", () => {
  assert.equal(applyCorrections("وتدافع سيوري عن بطولة IWGP للسيدات"), "وتدافع شوري عن بطولة IWGP للسيدات");
  assert.equal(applyCorrections("على فريق God's Eye (سوري وآمي سوهري)."), "على فريق God's Eye (شوري وآمي سوهري).");
  assert.equal(applyCorrections("على فريق God's Eye (آمي سوهري وسوري)."), "على فريق God's Eye (آمي سوهري وشوري).");
  assert.match(applyNamesGlossary("تواجه البطلة Syuri على اللقب"), /البطلة شوري على/);
});
test("a Syrian wrestler stays Syrian", () => {
  assert.equal(applyCorrections("المصارع سوري الأصل"), "المصارع سوري الأصل");
});
