import { test } from "node:test";
import assert from "node:assert/strict";
import { judge } from "../worker/src/budget.ts";

// INCIDENTS #1777: 60% used on the 27th day, 64.8% forecast, was reported as «near the limit».
test("60% used near the period's end is quiet; a real rise, 75% used, or an unknown pace still warns", () => {
  const now = Date.UTC(2026, 11, 18, 16);
  assert.deepEqual(judge({ cpuMs: 18_000_000, last24: { cpuMs: 430_000 } }, now).warn, []);
  assert.deepEqual(judge({ cpuMs: 18_000_000, last24: { cpuMs: 3_000_000 } }, now).warn, ["cpuMs"]);
  assert.deepEqual(judge({ cpuMs: 22_600_000, last24: { cpuMs: 100_000 } }, now).warn, ["cpuMs"]);
  assert.deepEqual(judge({ cpuMs: 18_000_000 }, now).warn, ["cpuMs"]);
});
