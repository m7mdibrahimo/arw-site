// INCIDENTS #1952 — the Matt Jackson story refused over «أصبحا» after both repair rounds, «كان ملهم», a text that never says who spoke.
import test from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, dualPronounsToPlural, speakerlessAppearance, titleVagueTopic, BLOCKING_QA_CODES } from "../scripts/news-qa";
import { brokenPieces, dualVerbsToPlural, repairWording } from "../scripts/editorial";

const quote = "وقال مات جاكسون عن أليكس شيلي وكريس سابين: «فهما لم يفقدا أي جزء من مستواهم، بل أصبحا أكثر ذكاء وحسابا للأمور».";
test("a dual verb the model keeps is made plural without it", async () => {
  const fixed = dualVerbsToPlural(quote, []);
  assert.match(fixed, /فهم لم يفقدوا أي جزء من مستواهم، بل أصبحوا أكثر ذكاء وحسابا/);
  const story = { title: "مات جاكسون يتحدث عن عرض AEW Worlds End", tags: ["AEW"], body: `${quote}\n\nوينتظر الجمهور هذا العرض.` };
  const r = await repairWording(story, BLOCKING_QA_CODES, "Matt Jackson", async () => '{"fixed":[]}');
  assert.equal(brokenPieces(r.article, BLOCKING_QA_CODES).filter(p => p.field === "body").length, 0);
  assert.match(r.article.body, /وينتظر الجمهور هذا العرض/);
});
test("women, nouns and clean sentences are left alone", () => {
  const women = "وقالت بليك مونرو إن الأمر تغير بعدما أصبحا معا.";
  assert.equal(dualVerbsToPlural(women), women);
  const clean = "وقال مات جاكسون إن المباراة كانت رائعة جدا.";
  assert.equal(dualVerbsToPlural(clean, []), clean);
});
test("«ملهما» is an adjective, not a dual pronoun", () => {
  for (const w of ["ملهما", "مبهما", "مساهما", "ومتهما"]) assert.equal(dualPronounsToPlural(`كان ${w} حقا`), `كان ${w} حقا`);
  assert.equal(dualPronounsToPlural("علاقتهما ومستواهما"), "علاقتهم ومستواهم");
});
test("a statement needs its speaker, a headline its reason", () => {
  assert.ok(speakerlessAppearance("وخلال ظهور في برنامج Self-Made Sessions، كشف عن تفاصيل تؤكد ذلك."));
  assert.equal(speakerlessAppearance("وخلال ظهوره في برنامج Self-Made Sessions، كشف عن تفاصيل."), null);
  assert.equal(speakerlessAppearance("وخلال ظهور في برنامج Self-Made Sessions، كشف ديف ميلتزر عن السبب."), null);
  assert.ok(checkArticle("عنوان", "وخلال ظهور في برنامج Self-Made Sessions، كشف عن تفاصيل تؤكد ذلك.", []).some(i => i.code === "speaker_missing"));
  assert.ok(BLOCKING_QA_CODES.includes("speaker_missing"));
  assert.ok(titleVagueTopic("تفاصيل عدم رغبة اتحاد AEW في التوقيع مع المصارعة جوليا"));
  assert.ok(titleVagueTopic("تفاصيل توقيت عودة إيه جيه لي المرتقبة إلى WWE"));
  assert.equal(titleVagueTopic("تقارير: اتحاد AEW لم يهتم بالتعاقد مع جوليا لأنه لا يراها مصارعة مميزة"), null);
});
test("Shelley is شيلي, and a feminine plural takes a feminine adjective", () => {
  assert.equal(applyCorrections("الوقوف أمام شيلين وسابين"), "الوقوف أمام شيلي وسابين");
  assert.equal(applyCorrections("بعد الأحداث والتفاعلات الأخير بين الفرق"), "بعد الأحداث والتفاعلات الأخيرة بين الفرق");
  assert.equal(applyCorrections("في العرض الأخير بعد التفاعلات الأخيرة"), "في العرض الأخير بعد التفاعلات الأخيرة");
});
