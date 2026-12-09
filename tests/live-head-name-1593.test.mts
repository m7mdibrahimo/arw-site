import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { liveHeadName } = require("../lib/show-seo.cjs");

// INCIDENTS #1593: a live page's head read «WWE Raw Adfree Live» / «WWE Smackdown Adfree Live» / «WWE NxT Live».
test("live page head keeps the program's own English name", () => {
  assert.equal(liveHeadName("WWE Raw Adfree"), "WWE RAW");
  assert.equal(liveHeadName("WWE Smackdown Adfree"), "WWE SmackDown");
  assert.equal(liveHeadName("WWE NxT"), "WWE NXT");
  assert.equal(liveHeadName("AEW Dynamite HD 1080p"), "AEW Dynamite");
  assert.equal(liveHeadName("WWE Survivor Series WarGames 2026"), "WWE Survivor Series WarGames 2026");
  assert.equal(liveHeadName("NJPW World Tag League 2026"), "NJPW World Tag League 2026");
});
