import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, checkArticle, dropRepeatedEnglishQuote } from "../scripts/news-qa.ts";
import { applyProofEdits, editIsGrounded } from "../scripts/editorial.ts";

const tweet = "BREAKING: Two Lucha Libre AAA Worldwide stars - Aerostar and Dinamico - will compete at the #TNAiMPACT events in El Paso, Texas on Friday & Saturday, December 18-19, at the El Paso County Coliseum.";
const src = `AAA's Aerostar & Dinamico Set For TNA Tapings\nTNA Wrestling made the announcement that Aerostar and Dinamico are set for their television tapings at the El Paso County Coliseum in El Paso, Texas.\n"${tweet}"`;
const story = "أعلن اتحاد TNA رسميا عن مشاركة الثنائي إيروستار وديناميكو، من اتحاد AAA، في تسجيلات عروض TNA التلفزيونية القادمة.\n\nوستقام هذه الفعاليات يومي الجمعة والسبت 18 و19 ديسمبر، في صالة El Paso County Coliseum بمدينة إل باسو في ولاية تكساس.";
const quote = `> "${tweet.replace("Aerostar", "إيروستار").replace("Dinamico", "ديناميكو")}"`;

test("the copy editor may translate a tweet whose show name is glued in a hashtag (#1769)", () => {
  const replace = '> "عاجل: نجوم اتحاد AAA إيروستار وديناميكو سيشاركون في عروض TNA iMPACT بمدينة إل باسو في ولاية تكساس يومي الجمعة والسبت 18 و19 ديسمبر في صالة El Paso County Coliseum."';
  const { applied, article } = applyProofEdits({ title: "إيروستار وديناميكو في تسجيلات TNA", body: `${story}\n\n${quote}`, tags: [] }, [{ field: "body", find: quote, replace, reason: "" } as any], src);
  assert.equal(applied.length, 1);
  assert.ok(!checkArticle(article.title, article.body).some(i => i.code === "english_quote"));
  assert.equal(editIsGrounded("عرض", "عرض WWE Raw", src), false); // a name the source never gives is still refused
});

test("an English tweet that only repeats a short announcement is dropped (#1769)", () => {
  assert.equal(dropRepeatedEnglishQuote(`${story}\n\n${quote}`, src), story);
});

test("the quote stays when it carries the story, is introduced, is Arabic, or the source is long (#1769)", () => {
  const thin = `أعلن اتحاد TNA الخبر.\n\n${quote}`;
  assert.equal(dropRepeatedEnglishQuote(thin, src), thin);
  const introduced = `${story}\n\nوكتب الاتحاد:\n\n${quote}`;
  assert.equal(dropRepeatedEnglishQuote(introduced, src), introduced);
  const arabic = `${story}\n\n> "سيشارك إيروستار وديناميكو في عروض TNA iMPACT بمدينة إل باسو"`;
  assert.equal(dropRepeatedEnglishQuote(arabic, src), arabic);
  const long = Array.from({ length: 120 }, (_, i) => "word" + String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26))).join(" ");
  assert.equal(dropRepeatedEnglishQuote(`${story}\n\n${quote}`, long), `${story}\n\n${quote}`);
});

test("«نجما اتحاد AAA» is a dual (#1769)", () => {
  assert.equal(applyCorrections("إيروستار وديناميكو نجما اتحاد AAA يشاركون في تسجيلات عروض TNA"), "إيروستار وديناميكو نجوم اتحاد AAA يشاركون في تسجيلات عروض TNA");
  assert.ok(!applyCorrections("وكان نجما WWE السابقان يستعدون").includes("نجوم WWE السابقان")); // half a fix is worse
  assert.equal(applyCorrections("أصبح نجما في الاتحاد"), "أصبح نجما في الاتحاد");
});
