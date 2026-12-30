// INCIDENTS #1973 — four stories stayed refused after both repair rounds for wording that needs no model.
import test from "node:test";
import assert from "node:assert/strict";
import { brokenPieces, closeOpenQuote, dualPeopleToPlural, promotionEventInTitle, quotesBalanced, repairIsSafe, repairWording } from "../scripts/editorial";
import { BLOCKING_QA_CODES, checkArticle, fixPeopleDuals } from "../scripts/news-qa";

const noModel = async () => null;
const left = (a: { title: string; body: string; tags: string[] }) => checkArticle(a.title, a.body, a.tags).filter(i => ["unbalanced_quotes", "dual_noun", "title_vague_topic"].includes(i.code));
const story = (body: string, title = "كيني أوميغا يتحدث عن حركة خطيرة في عرض AEW Worlds End") => ({ title, body, tags: ["AEW"] });

test("a quote that runs to the end of its paragraph is closed there", async () => {
  const open = "وأضاف أوميغا مازحا حول تلك اللقطة: \"هذا مجرد رأيي، إذا أعجب الجماهير فهذا رائع. أعتقد أنني قفزت من مكاني، لم تكن المسافة كافية.";
  const r = await repairWording(story(open), BLOCKING_QA_CODES, "It's just my opinion.", noModel);
  assert.ok(r.article.body.endsWith("لم تكن المسافة كافية\"."));
  assert.deepEqual(left(r.article), []);
  // where the reporter speaks again, the end of the quote is not guessed
  const unknown = "وقال أوميغا: «هذا مجرد رأيي في الأمر كله. وأضاف أن الجماهير أحبت النزال.";
  assert.equal(closeOpenQuote(unknown), unknown);
});

test("one refused sentence inside a long quote: its other sentences are not refused for half a quote mark", () => {
  const body = "وأضاف أوميغا: «لا أريد أعداء في المجال الذي أحبه. نحن شخصان قدما الكثير للمصارعة. هذا كل ما في الأمر».";
  const pieces = brokenPieces(story(body), BLOCKING_QA_CODES);
  assert.deepEqual(pieces.map(p => p.text), ["نحن شخصان قدما الكثير للمصارعة."]);
  assert.equal(pieces[0].problems.length, 1);
});

test("the last sentence of a quote, brothers, and a promotion's unnamed event", async () => {
  const kim = await repairWording(story("وأضاف: \"لا أريد أعداء في المجال الذي أحبه. نحن شخصان قدما الكثير للمصارعة ويحاول كل منا تقديم أفضل ما لديه\"."), BLOCKING_QA_CODES, "two people", noModel);
  assert.match(kim.article.body, /كل منا قدم الكثير للمصارعة/);
  assert.deepEqual(left(kim.article), []);
  assert.equal(dualPeopleToPlural("مؤكدا أنها استهدفت الأخوين بشكل خاص."), "مؤكدا أنها استهدفت الإخوة بشكل خاص.");
  assert.equal(dualPeopleToPlural("وجه الحارس تهديدا للشقيقين أمام الجماهير."), "وجه الحارس تهديدا للإخوة أمام الجماهير.");
  const avery = await repairWording(story("رد إيفري ستايلز على الاتهامات.", "إيفري ستايلز ينفي رفضه تجهيز الحلبة في عرض GCW"), BLOCKING_QA_CODES, "a GCW event", noModel);
  assert.equal(avery.article.title, "إيفري ستايلز ينفي رفضه تجهيز الحلبة في أحد عروض GCW");
  assert.deepEqual(left(avery.article), []);
  assert.equal(promotionEventInTitle("نتائج في عرض WWE RAW"), "نتائج في عرض WWE RAW");
});

test("the model may add the missing mark, never drop one", () => {
  assert.equal(quotesBalanced("قال: «نعم»."), true);
  assert.equal(quotesBalanced("قال: »نعم«."), false);
  assert.equal(repairIsSafe("وقال أوميغا: «هذا رأيي في الأمر.", "وقال أوميغا: «هذا رأيي في الأمر».", ["unbalanced_quotes"], ""), true);
  assert.equal(repairIsSafe("وقال أوميغا: «هذا رأيي في الأمر».", "وقال أوميغا: «هذا رأيي في الأمر.", ["unbalanced_quotes"], ""), false);
});

test("«فشلا في» after two names is a verb, after «يعد» a noun", () => {
  assert.equal(fixPeopleDuals("لكن كايل فليتشر وMJF فشلا في حساب المسافة"), "لكن كايل فليتشر وMJF فشلوا في حساب المسافة");
  assert.equal(fixPeopleDuals("في عرض AEW Worlds End: فشلا في حساب المسافة"), "في عرض AEW Worlds End: فشلوا في حساب المسافة");
  assert.equal(fixPeopleDuals("كان ذلك يعد فشلا في التخطيط"), "كان ذلك يعد فشلا في التخطيط");
});
