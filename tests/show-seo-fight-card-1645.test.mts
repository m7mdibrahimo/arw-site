import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const seo = require("../lib/show-seo.cjs");

// INCIDENTS #1645: «Tyson Fury vs. Anthony Joshua (2026)» filed under «Boxing» — the head named only «Boxing», never the fight.
const fury = {
  headline: "عرض تايسون فيوري ضد أنتوني جوشوا 11.12.2026 مترجم", title: "Tyson Fury vs. Anthony Joshua (2026)", programName: "Boxing",
  eventDate: "2026-12-11", day: "11 ديسمبر 2026", isLatest: true, description: "عرض تايسون فيوري ضد أنتوني جوشوا مترجم بالكامل مع جميع النزالات والأحداث.",
};

test("a fight card under the sport names the fighters in English in its head", () => {
  const r = seo.showSeoText(fury);
  assert.match(r.title, /— Fury vs Joshua$/);
  assert.ok(r.title.length <= 80, r.title);
  assert.match(r.description, /Tyson Fury vs\. Anthony Joshua December 11, 2026/);
  const forms = seo.showNameForms({ ...fury, aliases: [], isShow: true });
  for (const f of ["Tyson Fury vs. Anthony Joshua", "Fury vs Joshua", "Fury vs Joshua 2026"]) assert.ok(forms.includes(f), f);
});

test("a UFC card keeps its whole numbered card in the tail", () => {
  const r = seo.showSeoText({ headline: "عرض يو اف سي فايت نايت 295", title: "UFC Fight Night 295: Adesanya vs Kopylov", programName: "UFC Fight Night", eventDate: "2026-12-06", day: "6 ديسمبر 2026", isLatest: true });
  assert.match(r.title, /— UFC Fight Night 295: Adesanya vs Kopylov$/);
});
