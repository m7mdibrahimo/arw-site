import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { showAbout } = createRequire(import.meta.url)("../lib/show-about.cjs");
const base = { dot: "27.11.2026", programName: "The Toni Storm Tapes", federation: "AEW", eventDate: "2026-11-27", day: "27 نوفمبر 2026", duration: "00:10:51", servers: 5, qualities: ["720p"] };

test("a program's episode is aired and is called an episode, its number and date never side by side", () => {
  const a = showAbout({ ...base, name: "برنامج أشرطة توني ستورم - الحلقة 1" });
  assert.equal(a.heading, "عن برنامج أشرطة توني ستورم - الحلقة 1 مترجمة كاملة 27.11.2026");
  assert.match(a.paragraphs[0], /الذي عُرض يوم الجمعة 27 نوفمبر 2026/);
  assert.match(a.paragraphs[0], /شاهد الحلقة أونلاين عبر 5 سيرفرات، أو حمّلها بجودة/);
});

test("a show keeps its own words", () => {
  const a = showAbout({ ...base, name: "عرض الرو", programName: "WWE RAW" });
  assert.equal(a.heading, "عن عرض الرو 27.11.2026 كامل مترجم");
  assert.match(a.paragraphs[0], /الذي أقيم يوم .* شاهد العرض أونلاين .* حمّله بجودة/);
});
