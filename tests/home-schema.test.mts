// The home page's structured data (INCIDENTS #870): it is the page Google picks for the site's biggest queries
// («عرض الرو الاخير», «عرض سماك داون الاخير», «مصارعة حرة»), so its head says it is a collection page listing the
// latest episodes — head only, nothing a visitor sees, and the owner's four sections stay exactly as they are (#502).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const home = fs.readFileSync("index.njk", "utf-8");

test("the home page is a CollectionPage with an ItemList of the latest shows", () => {
  assert.match(home, /"@type": "CollectionPage"/);
  assert.match(home, /"mainEntity": \{\s*"@type": "ItemList",\s*"itemListElement": \[/);
  assert.match(home, /for item in collections\.shows/);
  assert.match(home, /item\.url \| cleanUrl/);
  assert.match(home, /"@type": "Thing", "name": "Professional Wrestling", "sameAs": "https:\/\/en\.wikipedia\.org\/wiki\/Professional_wrestling"/);
});

test("the owner's four sections under the site name are untouched", () => {
  const names = [...home.matchAll(/"@type": "SiteNavigationElement",\s*"position": \d,\s*"name": "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(names, ["عروض المصارعة", "مكتبة العروض", "الأخبار", "نوستالجيا"]);
});

test("the home page's head is a few plain names, never a list of searches (INCIDENTS #1849)", () => {
  // 65 hidden search phrases stood here (#914, #1147, #1250) when the page fell from place 2 to page two of Google for
  // «عروض المصارعة الحرة», days after the show pages with the same lists.
  const page = (home.match(/"@type": "CollectionPage"[\s\S]*?"about":/) || [])[0] || "";
  const keywords = JSON.parse((page.match(/"keywords": (\[[^\]]*\])/) || [])[1]);
  assert.ok(keywords.length <= 6 && keywords[0] === "عروض المصارعة الحرة", keywords.join());
  assert.ok(!page.includes('"alternateName"'));
  const title = (home.match(/<title>([^<]+)<\/title>/) || [])[1];
  assert.equal(title, "عرب راسلنج | عروض المصارعة الحرة مترجمة اون لاين");
  assert.ok(page.includes(`"name": "${title}"`));
  // the site's own name keeps the ways it is spelled: that is how people look for it
  assert.match(home, /"@type": "WebSite"[\s\S]{0,160}"alternateName": \["عرب ريسلنج"/);
  // the finished home page goes through the same cut as every page
  assert.ok(!/_site\[/.test((fs.readFileSync("eleventy.config.js", "utf-8").match(/addTransform\("plainHead"[\s\S]*?\n  \}\);/) || [])[0]));
});

test("no page's head carries another site's name (INCIDENTS #1849)", () => {
  assert.ok(!/واتش ريسلينج \||Watch Wrestling\)|"Watch Wrestling"/.test(fs.readFileSync("pages/shows.njk", "utf-8")));
});

test("the home page leaves «الأخير» to each program's newest show page (owner 2026-12-27)", () => {
  // «عرض الرو الأخير» in its description and structured data asked Google for the searches the show pages are for
  const head = home.slice(0, home.search(/<\/head>/i));
  assert.doesNotMatch(head.replace(/\{#[\s\S]*?#\}/g, ""), /عرض الرو الأخير|عرض الرو الاخير|سماك داون الأخير|سماك داون الاخير/);
});
