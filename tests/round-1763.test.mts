import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections } from "../scripts/news-qa.ts";
import { applyProofEdits } from "../scripts/editorial.ts";

const run = (body: string, find: string, replace: string) =>
  applyProofEdits({ title: "عنوان", body, tags: [] }, [{ field: "body", find, replace, reason: "" }] as any).article.body;

test("«حلقة» → «عرض» never leaves a feminine verb or two dates side by side behind it (#1763)", () => {
  const body = "سجل اتحاد WWE حلقة 29 ديسمبر من عرض WWE NXT يوم 16 ديسمبر في أورلاندو. وهذه آخر حلقة من العرض في عام 2026، وشهدت التمهيد لمواجهات قوية.";
  assert.equal(run(body, "سجل اتحاد WWE حلقة 29 ديسمبر من عرض WWE NXT", "سجل اتحاد WWE عرض WWE NXT ليوم 29 ديسمبر"), body);
  assert.equal(run(body, "وهذه آخر حلقة من العرض في عام 2026", "وهذا آخر عرض في عام 2026"), body);
});

test("the same edit still goes through where the sentence stays right (#1763)", () => {
  assert.equal(run("وهذه آخر حلقة من العرض في عام 2026. وشهدت الليلة نزالات قوية.", "وهذه آخر حلقة من العرض في عام 2026", "وهذا آخر عرض في عام 2026"),
    "وهذا آخر عرض في عام 2026. وشهدت الليلة نزالات قوية.");
});

test("the show (masculine) «شهد» (#1763)", () => {
  assert.equal(applyCorrections("وهذا آخر عرض في عام 2026، وشهدت التمهيد لمواجهات"), "وهذا آخر عرض في عام 2026، وشهد التمهيد لمواجهات");
  assert.equal(applyCorrections("وهذا آخر عرض في عام 2026، وشهدت الليلة نزالات"), "وهذا آخر عرض في عام 2026، وشهدت الليلة نزالات");
});
