// INCIDENTS #1968 — a repaired list line lost its «- », and a crowbar became «عجلة الحديد».
import test from "node:test";
import assert from "node:assert/strict";
import { applyProofEdits, keepListMark, repairWording } from "../scripts/editorial";
import { BLOCKING_QA_CODES, applyCorrections } from "../scripts/news-qa";

const line = "- سيخوض دراغون لي وكارميلو هايز المواجهة يوم 4 يناير، وقد ظهرا معا في الحلبة.";
const fixed = "سيخوض دراغون لي وكارميلو هايز المواجهة يوم 4 يناير، وقد ظهر النجوم معا في الحلبة.";
const story = { title: "دراغون لي يواجه كارميلو هايز في عرض WWE RAW", tags: ["WWE"], body: `**ما أعجبنا**\n- ينتظر الجمهور هذا العرض.\n${line}` };

test("a refused list line that is rewritten stays in its list", async () => {
  for (const text of [fixed, `- ${fixed}`]) {
    const r = await repairWording(story, BLOCKING_QA_CODES, "Dragon Lee and Carmelo Hayes will wrestle on Raw January 4.", async () => JSON.stringify({ fixed: [{ id: 0, text }] }));
    assert.equal(r.article.body.split("\n")[2], `- ${fixed}`);
  }
  assert.equal(keepListMark("جملة عادية", "جملة سليمة"), "جملة سليمة");
  assert.equal(keepListMark("- سطر", ""), "");
});

test("a proofreading edit keeps the mark too", () => {
  const body = "- شهد العرض مواجهه قوية بين النجوم.\n- سطر ثان.";
  const r = applyProofEdits({ ...story, body }, [{ field: "body", find: "- شهد العرض مواجهه قوية", replace: "شهد العرض مواجهة قوية", reason: "إملاء" }]);
  assert.equal(r.article.body, "- شهد العرض مواجهة قوية بين النجوم.\n- سطر ثان.");
});

test("crowbar", () => {
  assert.equal(applyCorrections("بعد ضربة بعجلة الحديد."), "بعد ضربة بعتلة حديدية.");
  assert.equal(applyCorrections("عجلة القيادة"), "عجلة القيادة");
});
