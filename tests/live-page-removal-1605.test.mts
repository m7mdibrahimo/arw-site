import { test } from "node:test";
import assert from "node:assert/strict";
import { keepPost } from "../worker/src/live.ts";

// INCIDENTS #1605: a show's posts were forgotten in the same run its three days ended, so the show left the state before
// its page could be removed — /live/raw-30-11-2026/ stayed on the site and in the sitemap for weeks.
test("an old show's posts stay until its live page is removed", () => {
  const day = 86_400_000, now = Date.UTC(2026, 11, 10);
  const minDate = "2026-12-08";
  const post = { date: "2026-11-30" };
  assert.equal(keepPost({ date: "2026-12-09" }, undefined, minDate, now), true);
  assert.equal(keepPost(post, { end: now - day, page: "done" }, minDate, now), true);
  assert.equal(keepPost(post, { end: now - 10 * day, page: "done" }, minDate, now), true);   // the page still has to go
  assert.equal(keepPost(post, { end: now - 10 * day, page: "gone" }, minDate, now), false);  // gone: forget the posts
  assert.equal(keepPost(post, undefined, minDate, now), false);
});
