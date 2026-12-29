// INCIDENTS #1947 — the self-review turned a right «وفاة برونسون ريد» into «غياب», from the model's old memory, and saved it as a lesson.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applyProofEdits, editDeniesADeath } from "../scripts/editorial";
import { judgePrompt, lessonOf, reviewPrompt } from "../scripts/second-look";

const src = "Femi’s WWE future had been the subject of speculation following the death of Bronson Reed in November.";
const story = { title: "أوبا فيمي يواجه بيج كاس في عرض WWE RAW", tags: ["WWE"], body: "تأتي هذه العودة بعد فترة من التكهنات حول مستقبل أوبا فيمي عقب وفاة برونسون ريد في نوفمبر الماضي." };
const edit = { field: "body" as const, kind: "meaning", find: "وفاة برونسون ريد في نوفمبر الماضي", replace: "غياب برونسون ريد في نوفمبر", en: "death of Bronson Reed", wrong: "وفاة برونسون ريد", right: "غياب برونسون ريد" };

test("a death the source tells of is never edited out, and never becomes a lesson", () => {
  for (const e of [edit, { ...edit, en: "" }, { ...edit, en: "absence of Bronson Reed" }])
    assert.equal(applyProofEdits(story, [e], src, true).article.body, story.body);
  assert.equal(lessonOf({ ...edit, en: "following the death of Bronson Reed" }, src), null);
});
test("another wording of the death, and a death the source doesn't tell of, can still be corrected", () => {
  assert.equal(editDeniesADeath("وفاة برونسون ريد", "رحيل برونسون ريد", src), false);
  assert.equal(editDeniesADeath("بعد وفاته", "بعد إصابته", "He returned after his injury."), false);
  assert.equal(editDeniesADeath("بعد وفاته", "بعد إصابته", "After his injury he spoke of the death of a friend.", "After his injury"), false);
  assert.equal(editDeniesADeath("مباراة الموت", "نزال القفص", "They meet in a death match."), false);
});
test("both questions say that the source is newer than the model's memory", () => {
  const s = { title: "t", text: src };
  assert.match(reviewPrompt(story.title, story.body, s, ""), /المصدر أحدث من معلوماتك/);
  const j = judgePrompt([edit], s);
  assert.match(j, /المصدر أحدث من معلوماتك/);
  assert.match(j, /الجملة في المصدر: death of Bronson Reed/);
  assert.ok(!JSON.parse(fs.readFileSync("editorial/lessons.json", "utf8")).lessons.some((l: { right: string }) => /غياب برونسون ريد/.test(l.right)));
});
