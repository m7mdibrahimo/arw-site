// «WWE NxT Live 29/12/26» on 1max: the day before the month. Read as month 29 the post was dropped, and NXT of
// 29 December was missing from «بث مباشر» (INCIDENTS #1948).
import test from "node:test";
import assert from "node:assert/strict";
import { identify, titleDate } from "../worker/src/live.ts";

const NOW = Date.parse("2027-01-04T10:00:00Z");

test("a day that can't be a month is the day", () => {
  assert.equal(titleDate("WWE NxT Live 29/12/26"), "2026-12-29");
  assert.equal(identify("WWE NxT Live 29/12/26")?.key, "nxt-2026-12-29");
  assert.equal(identify("WWE NxT Live 29/12/26")?.name, "WWE NxT");
});
test("a date that can be read both ways is the near one, on the program's weekday", () => {
  assert.equal(identify("WWE NxT Live 05/01/27", NOW)?.key, "nxt-2027-01-05");
  assert.equal(identify("WWE NxT Live 1/5/27", NOW)?.key, "nxt-2027-01-05");
  // 6 January is a Wednesday: not NXT's day, so the date stays as written
  assert.equal(identify("WWE NxT Live 06/01/27", NOW)?.key, "nxt-2027-06-01");
});
test("the usual dates stay as they are", () => {
  assert.equal(identify("WWE NxT Live 12/22/26", NOW)?.key, "nxt-2026-12-22");
  assert.equal(identify("AEW Dynamite Live 1/6/27", NOW)?.key, "dynamite-2027-01-06");
  assert.equal(identify("WWE Raw Live Adfree 28/12/26 December 28th 2026", NOW)?.key, "raw-2026-12-28");
  assert.equal(titleDate("Nothing 13/13/26"), null);
});
