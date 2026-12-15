import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ns from "../lib/newest-show.cjs";
const { newestShow, isNewestUrl, headProgramName } = ns as any;

// INCIDENTS #1680: «الأخير» in the head went to the show whose file was added last, not the newest one
const show = (url: string, aired: string, added: string) => ({ url, eventDate: new Date(aired), timestamp: Date.parse(added) });

test("an older episode uploaded late does not take «الأخير» from the newest one", () => {
  const shows = [show("/raw-30-11/", "2026-11-30", "2026-12-15T00:02:16Z"), show("/raw-07-12/", "2026-12-07", "2026-12-11T11:46:34Z")];
  const library = [{ latest: shows[0], newest: newestShow(shows) }];
  assert.equal(library[0].newest.url, "/raw-07-12/");
  assert.equal(isNewestUrl(library, "/raw-07-12/"), true);
  assert.equal(isNewestUrl(library, "/raw-30-11/"), false);
});

test("two shows of one day: the one added last", () => {
  assert.equal(newestShow([show("/a/", "2026-12-01", "2026-12-02T01:00:00Z"), show("/b/", "2026-12-01", "2026-12-02T05:00:00Z")]).url, "/b/");
  assert.equal(newestShow([]), null);
});

test("a requested show from 2021 is never «الأخير», and its head names the show, not the requests section", () => {
  const old = show("/sd-2021/", "2021-07-16", "2026-12-13T21:11:03Z");
  assert.equal(isNewestUrl([{ newest: old }], "/sd-2021/"), false);
  assert.equal(headProgramName("طلبات الاعضاء المميزين", "WWE Smackdown 16.07.2021"), "WWE Smackdown");
  assert.equal(headProgramName("WWE RAW", "WWE RAW 14.12.2026"), "WWE RAW");
});

test("the library page's head names the newest show by air date; its picture stays the last added one's", () => {
  assert.match(fs.readFileSync("eleventy.config.js", "utf8"), /prog: \{ \.\.\.prog, latest: prog\.newest, lastAdded: prog\.latest \}/);
  const src = fs.readFileSync("pages/library-program.njk", "utf8");
  assert.doesNotMatch(src.slice(src.indexOf("</head>")), /lp\.prog\.latest\./);
});
