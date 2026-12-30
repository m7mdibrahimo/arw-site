import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// INCIDENTS #1173: GCW Rock Bottom was renamed «… 25.09.2026» → «… (2026)» in the panel, its page moved to a new address,
// but the sitemap kept «lastmod 2026-09-27», so Google never re-crawled it and kept the old dated URL as canonical.
test("a panel edit that changes the title stamps url_changed", async () => {
  const { stampUrlChange } = await import("../worker/src/studio");
  const before = "---\ntitle: GCW Rock Bottom 25.09.2026\ndate: 2026-09-27T08:22:00.000+03:00\n---\n\nbody\n";
  const renamed = "---\ntitle: GCW Rock Bottom (2026)\ndate: 2026-09-27T08:22:00.000+03:00\n---\n\nbody\n";
  const out = stampUrlChange(before, renamed, "2026-11-09T04:33:25.000Z");
  assert.match(out, /^url_changed: 2026-11-09T04:33:25\.000Z$/m);
  assert.ok(out.endsWith("---\n\nbody\n"));
  // a second rename replaces the stamp instead of adding another line
  const again = stampUrlChange(out, out.replace("(2026)", "Night 1 (2026)"), "2026-11-10T00:00:00.000Z");
  assert.equal(again.match(/^url_changed:/gm)!.length, 1);
  assert.match(again, /^url_changed: 2026-11-10T00:00:00\.000Z$/m);
  // other edits leave the file alone (quotes around the same title don't count as a change)
  const edited = before.replace("body", "new body");
  assert.equal(stampUrlChange(before, edited, "x"), edited);
  assert.equal(stampUrlChange(before, before.replace("title: GCW Rock Bottom 25.09.2026", 'title: "GCW Rock Bottom 25.09.2026"'), "x"), before.replace("title: GCW Rock Bottom 25.09.2026", 'title: "GCW Rock Bottom 25.09.2026"'));
  assert.match(fs.readFileSync("worker/src/studio.ts", "utf8"), /body\.content = stampUrlChange\(existing\.content, body\.content,/);
});

test("the sitemap and dateModified use url_changed when it is later than the date", () => {
  // both read lib/page-dates.cjs now, which takes url_changed into the last change (INCIDENTS #1257)
  assert.match(fs.readFileSync("pages/sitemap.njk", "utf8"), /item\.inputPath \| pageDates\(item\.date, item\.data\)\)\.modifiedMs \| isoDay/);
  assert.match(fs.readFileSync("_includes/post-layout.njk", "utf8"), /url_changed: url_changed \}\) %\}/);
  assert.match(fs.readFileSync("_includes/post-layout.njk", "utf8"), /"dateModified": \{\{ pd\.modified/);
  assert.match(fs.readFileSync("content/shows/20260927052200-gcw-rock-bottom-2026.md", "utf8"), /^url_changed: 2026-11-09/m);
});

// INCIDENTS #1985: a headline fix pinned the file name (with its 14-digit stamp) as the address, but a story's address never has the
// stamp, so the page moved. Two November stories were moved the same way; their old addresses redirect, so they stay.
test("a story's pinned address never carries the file's time stamp", () => {
  const settled = ["20261121002537-", "20261121203137-"];
  const moved = fs.readdirSync("content/news").filter((f) => f.endsWith(".md") && !settled.some((s) => f.startsWith(s))
    && /^permalink: *"?\/news\/\d{14}-/m.test(fs.readFileSync(`content/news/${f}`, "utf8")));
  assert.deepEqual(moved, []);
});
