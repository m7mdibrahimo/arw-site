import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// INCIDENTS #1606: a show's BreadcrumbList named its program in English only («WWE RAW»); it carries the Arabic name too
// («عرض الرو — WWE RAW») for «عرض الرو / عرض سماك داون» searches. Structured data only — nothing visible changes.
test("the show breadcrumb names the program in Arabic and English", () => {
  const t = fs.readFileSync(new URL("../_includes/post-layout.njk", import.meta.url), "utf8");
  const crumb = t.slice(t.indexOf('"@type": "BreadcrumbList"'), t.indexOf("pageTitle | escape", t.indexOf('"@type": "BreadcrumbList"')));
  assert.match(crumb, /ldProg\.arName[^\n]*~ ' — '[^\n]*ldProg\.name \| officialCase/);
});
